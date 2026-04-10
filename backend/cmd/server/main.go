package main

import (
	"context"
	"fmt"
	"log"
	"os"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Product represents our DB schema for finished goods
type Product struct {
	ID        int     `json:"id"`
	Name      string  `json:"name"`
	Price     float64 `json:"price"`
	Stock     int     `json:"stock"`
	CreatedAt string  `json:"created_at,omitempty"`
}

// Material represents our DB schema for raw ingredients (fabric, sponge, etc)
type Material struct {
	ID            int     `json:"id"`
	Name          string  `json:"name"`
	Unit          string  `json:"unit"`
	StockQuantity float64 `json:"stock_quantity"`
	CreatedAt     string  `json:"created_at,omitempty"`
}

// BOMItem represents a single component requirement for a product
type BOMItem struct {
	ID               int     `json:"id"`
	ProductID        int     `json:"product_id"`
	MaterialID       *int    `json:"material_id,omitempty"`
	ComponentProductID *int  `json:"component_product_id,omitempty"`
	QuantityRequired float64 `json:"quantity_required"`
}

// BOMResponse is used for joining material or product data in BOM listings
type BOMResponse struct {
	ID               int      `json:"id"`
	MaterialID       *int     `json:"material_id,omitempty"`
	ComponentID      *int     `json:"component_id,omitempty"`
	Name             string   `json:"name"`
	Type             string   `json:"type"` // 'Material' or 'Product'
	Unit             string   `json:"unit"`
	QuantityRequired float64  `json:"quantity_required"`
}

// Order represents a customer order
type Order struct {
	ID           int     `json:"id"`
	CustomerName string  `json:"customer_name"`
	ProductID    int     `json:"product_id"`
	ProductName  string  `json:"product_name,omitempty"`
	Quantity     float64 `json:"quantity"`
	Status       string  `json:"status"` // 'Pending', 'In Production', 'Completed'
	CreatedAt    string  `json:"created_at,omitempty"`
}

// Requirement represents the calculated total material needed for an order
type Requirement struct {
	MaterialID int     `json:"material_id"`
	Name       string  `json:"name"`
	TotalQty   float64 `json:"total_qty"`
	Unit       string  `json:"unit"`
}

func main() {
	// 1. Connection Pool (pgxpool) - Ultra Fast
	dbURL := fmt.Sprintf(
		"postgres://%s:%s@%s:5432/%s",
		os.Getenv("DB_USER"),
		os.Getenv("DB_PASSWORD"),
		os.Getenv("DB_HOST"),
		os.Getenv("DB_NAME"),
	)

	pool, err := pgxpool.New(context.Background(), dbURL)
	if err != nil {
		log.Fatalf("Unable to connect to database: %v\n", err)
	}
	defer pool.Close()

	log.Println("✅ PostgreSQL Connection Pool Ready")

	// Create tables if they don't exist (safety layer)
	createTables(pool)

	// 2. Initialize Fiber App
	app := fiber.New(fiber.Config{
		AppName: "Liva ERP API Layer",
	})
	
	// Add CORS middleware
	app.Use(cors.New(cors.Config{
		AllowOrigins: "*",
		AllowHeaders: "Origin, Content-Type, Accept",
	}))
	
	app.Use(logger.New())

	// 3. Setup Routes
	setupRoutes(app, pool)

	// 4. Start Server
	log.Fatal(app.Listen(":3000"))
}

func createTables(pool *pgxpool.Pool) {
	queries := []string{
		`CREATE TABLE IF NOT EXISTS products (
			id SERIAL PRIMARY KEY,
			name TEXT,
			price NUMERIC,
			stock INT,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);`,
		`CREATE TABLE IF NOT EXISTS materials (
			id SERIAL PRIMARY KEY,
			name TEXT NOT NULL,
			unit TEXT NOT NULL, -- 'Metre', 'Adet', 'Kg'
			stock_quantity NUMERIC DEFAULT 0,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);`,
		`CREATE TABLE IF NOT EXISTS bill_of_materials (
			id SERIAL PRIMARY KEY,
			product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
			material_id INTEGER REFERENCES materials(id) ON DELETE RESTRICT,
			component_product_id INTEGER REFERENCES products(id) ON DELETE RESTRICT,
			quantity_required NUMERIC NOT NULL,
			CHECK (
				(material_id IS NOT NULL AND component_product_id IS NULL) OR
				(material_id IS NULL AND component_product_id IS NOT NULL)
			)
		);`,
		`CREATE TABLE IF NOT EXISTS orders (
			id SERIAL PRIMARY KEY,
			customer_name TEXT NOT NULL,
			product_id INTEGER REFERENCES products(id),
			quantity NUMERIC NOT NULL DEFAULT 1,
			status TEXT DEFAULT 'Pending',
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);`,
	}

	for _, q := range queries {
		_, err := pool.Exec(context.Background(), q)
		if err != nil {
			log.Fatalf("Failed to create tables: %v", err)
		}
	}
}

func setupRoutes(app *fiber.App, pool *pgxpool.Pool) {
	api := app.Group("/api")

	// GET /api/products -> List all products
	api.Get("/products", func(c *fiber.Ctx) error {
		rows, err := pool.Query(context.Background(), "SELECT id, name, price, stock FROM products ORDER BY id DESC")
		if err != nil {
			return c.Status(500).JSON(fiber.Map{"error": err.Error()})
		}
		defer rows.Close()

		var products []Product
		for rows.Next() {
			var p Product
			if err := rows.Scan(&p.ID, &p.Name, &p.Price, &p.Stock); err != nil {
				return c.Status(500).JSON(fiber.Map{"error": err.Error()})
			}
			products = append(products, p)
		}

		// Ensure we don't return null for empty slice
		if products == nil {
			products = []Product{}
		}

		return c.JSON(fiber.Map{
			"status": "success",
			"data":   products,
		})
	})

	// POST /api/products -> Add a new product
	api.Post("/products", func(c *fiber.Ctx) error {
		p := new(Product)
		if err := c.BodyParser(p); err != nil {
			return c.Status(400).JSON(fiber.Map{"error": "Invalid request body"})
		}

		// Insert into DB
		query := `INSERT INTO products (name, price, stock) VALUES ($1, $2, $3) RETURNING id`
		err := pool.QueryRow(context.Background(), query, p.Name, p.Price, p.Stock).Scan(&p.ID)
		if err != nil {
			return c.Status(500).JSON(fiber.Map{"error": err.Error()})
		}

		return c.Status(201).JSON(fiber.Map{
			"status": "success",
			"message": "Product created",
			"data":   p,
		})
	})

	// GET /api/materials -> List all raw materials
	api.Get("/materials", func(c *fiber.Ctx) error {
		rows, err := pool.Query(context.Background(), "SELECT id, name, unit, stock_quantity FROM materials ORDER BY id DESC")
		if err != nil {
			return c.Status(500).JSON(fiber.Map{"error": err.Error()})
		}
		defer rows.Close()

		var materials []Material
		for rows.Next() {
			var m Material
			if err := rows.Scan(&m.ID, &m.Name, &m.Unit, &m.StockQuantity); err != nil {
				return c.Status(500).JSON(fiber.Map{"error": err.Error()})
			}
			materials = append(materials, m)
		}

		if materials == nil {
			materials = []Material{}
		}

		return c.JSON(fiber.Map{
			"status": "success",
			"data":   materials,
		})
	})

	// POST /api/materials -> Add a new raw material
	api.Post("/materials", func(c *fiber.Ctx) error {
		m := new(Material)
		if err := c.BodyParser(m); err != nil {
			return c.Status(400).JSON(fiber.Map{"error": "Invalid request body"})
		}

		query := `INSERT INTO materials (name, unit, stock_quantity) VALUES ($1, $2, $3) RETURNING id`
		err := pool.QueryRow(context.Background(), query, m.Name, m.Unit, m.StockQuantity).Scan(&m.ID)
		if err != nil {
			return c.Status(500).JSON(fiber.Map{"error": err.Error()})
		}

		return c.Status(201).JSON(fiber.Map{
			"status": "success",
			"message": "Material created",
			"data":   m,
		})
	})

	// GET /api/bom/:productId -> Get recipe for a specific product (Hierarchical)
	api.Get("/bom/:productId", func(c *fiber.Ctx) error {
		productId := c.Params("productId")
		query := `
			SELECT 
				b.id, 
				b.material_id, 
				b.component_product_id,
				COALESCE(m.name, p2.name) as name,
				CASE WHEN b.material_id IS NOT NULL THEN 'Material' ELSE 'Product' END as type,
				COALESCE(m.unit, 'Adet') as unit,
				b.quantity_required 
			FROM bill_of_materials b
			LEFT JOIN materials m ON b.material_id = m.id
			LEFT JOIN products p2 ON b.component_product_id = p2.id
			WHERE b.product_id = $1
			ORDER BY type DESC, name ASC`
		
		rows, err := pool.Query(context.Background(), query, productId)
		if err != nil {
			return c.Status(500).JSON(fiber.Map{"error": err.Error()})
		}
		defer rows.Close()

		var recipe []BOMResponse
		for rows.Next() {
			var r BOMResponse
			if err := rows.Scan(&r.ID, &r.MaterialID, &r.ComponentID, &r.Name, &r.Type, &r.Unit, &r.QuantityRequired); err != nil {
				return c.Status(500).JSON(fiber.Map{"error": err.Error()})
			}
			recipe = append(recipe, r)
		}

		if recipe == nil {
			recipe = []BOMResponse{}
		}

		return c.JSON(fiber.Map{
			"status": "success",
			"data":   recipe,
		})
	})

	// POST /api/bom -> Add/Update a recipe item
	api.Post("/bom", func(c *fiber.Ctx) error {
		b := new(BOMItem)
		if err := c.BodyParser(b); err != nil {
			return c.Status(400).JSON(fiber.Map{"error": "Invalid request body"})
		}

		// Simple insert for hierarchical BOM
		query := `
			INSERT INTO bill_of_materials (product_id, material_id, component_product_id, quantity_required) 
			VALUES ($1, $2, $3, $4)
			RETURNING id`
		
		err := pool.QueryRow(context.Background(), query, b.ProductID, b.MaterialID, b.ComponentProductID, b.QuantityRequired).Scan(&b.ID)
		if err != nil {
			return c.Status(500).JSON(fiber.Map{"error": err.Error()})
		}

		return c.Status(201).JSON(fiber.Map{
			"status": "success",
			"message": "BOM item added",
			"data":   b,
		})
	})

	// GET /api/orders -> List all orders
	api.Get("/orders", func(c *fiber.Ctx) error {
		query := `
			SELECT o.id, o.customer_name, o.product_id, p.name as product_name, o.quantity, o.status, o.created_at
			FROM orders o
			JOIN products p ON o.product_id = p.id
			ORDER BY o.id DESC`
		
		rows, err := pool.Query(context.Background(), query)
		if err != nil {
			return c.Status(500).JSON(fiber.Map{"error": err.Error()})
		}
		defer rows.Close()

		var orders []Order
		for rows.Next() {
			var o Order
			if err := rows.Scan(&o.ID, &o.CustomerName, &o.ProductID, &o.ProductName, &o.Quantity, &o.Status, &o.CreatedAt); err != nil {
				return c.Status(500).JSON(fiber.Map{"error": err.Error()})
			}
			orders = append(orders, o)
		}

		if orders == nil {
			orders = []Order{}
		}

		return c.JSON(fiber.Map{
			"status": "success",
			"data":   orders,
		})
	})

	// POST /api/orders -> Create a new order
	api.Post("/orders", func(c *fiber.Ctx) error {
		o := new(Order)
		if err := c.BodyParser(o); err != nil {
			return c.Status(400).JSON(fiber.Map{"error": "Invalid request body"})
		}

		query := `INSERT INTO orders (customer_name, product_id, quantity) VALUES ($1, $2, $3) RETURNING id`
		err := pool.QueryRow(context.Background(), query, o.CustomerName, o.ProductID, o.Quantity).Scan(&o.ID)
		if err != nil {
			return c.Status(500).JSON(fiber.Map{"error": err.Error()})
		}

		return c.Status(201).JSON(fiber.Map{
			"status": "success",
			"message": "Order created",
			"data":   o,
		})
	})

	// GET /api/orders/:id/requirements -> Recursive BOM Explosion
	api.Get("/orders/:id/requirements", func(c *fiber.Ctx) error {
		orderId := c.Params("id")
		
		// 1. Get Order details
		var productID int
		var orderQty float64
		err := pool.QueryRow(context.Background(), "SELECT product_id, quantity FROM orders WHERE id = $1", orderId).Scan(&productID, &orderQty)
		if err != nil {
			return c.Status(404).JSON(fiber.Map{"error": "Order not found"})
		}

		// 2. Explode BOM
		requirements := make(map[int]*Requirement)
		err = explodeBOM(pool, productID, orderQty, requirements)
		if err != nil {
			return c.Status(500).JSON(fiber.Map{"error": "Explosion failed: " + err.Error()})
		}

		// Convert map to slice
		var result []Requirement
		for _, req := range requirements {
			result = append(result, *req)
		}

		return c.JSON(fiber.Map{
			"status": "success",
			"data":   result,
		})
	})
}

// explodeBOM is a recursive function to calculate total material requirements
func explodeBOM(pool *pgxpool.Pool, productID int, multiplier float64, totals map[int]*Requirement) error {
	query := `
		SELECT material_id, component_product_id, quantity_required 
		FROM bill_of_materials 
		WHERE product_id = $1`
	
	rows, err := pool.Query(context.Background(), query, productID)
	if err != nil {
		return err
	}
	defer rows.Close()

	for rows.Next() {
		var matID, compProdID *int
		var qtyReq float64
		if err := rows.Scan(&matID, &compProdID, &qtyReq); err != nil {
			return err
		}

		totalNeeded := qtyReq * multiplier

		if matID != nil {
			// It's a raw material - add to totals
			if existing, ok := totals[*matID]; ok {
				existing.TotalQty += totalNeeded
			} else {
				// Get material name and unit
				var name, unit string
				pool.QueryRow(context.Background(), "SELECT name, unit FROM materials WHERE id = $1", *matID).Scan(&name, &unit)
				totals[*matID] = &Requirement{
					MaterialID: *matID,
					Name:       name,
					TotalQty:   totalNeeded,
					Unit:       unit,
				}
			}
		} else if compProdID != nil {
			// It's a sub-product - recurse!
			err := explodeBOM(pool, *compProdID, totalNeeded, totals)
			if err != nil {
				return err
			}
		}
	}
	return nil
}
