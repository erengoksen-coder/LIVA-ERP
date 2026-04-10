package domain

import "time"

// Product represents a sofa model.
type Product struct {
	ID          int       `json:"id"`
	SKU         string    `json:"sku"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// Material represents a raw material (fabric, sponge, wood, etc).
type Material struct {
	ID            int       `json:"id"`
	Code          string    `json:"code"`
	Name          string    `json:"name"`
	Unit          string    `json:"unit"`
	StockQuantity float64   `json:"stock_quantity"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

// BOM (Bill Of Materials) represents the required materials for a Product.
type BOM struct {
	ID               int     `json:"id"`
	ProductID        int     `json:"product_id"`
	MaterialID       int     `json:"material_id"`
	QuantityRequired float64 `json:"quantity_required"`
}

// ProductionBatch represents a scheduled or ongoing manufacturing batch.
type ProductionBatch struct {
	ID          int        `json:"id"`
	BatchNumber string     `json:"batch_number"`
	ProductID   int        `json:"product_id"`
	Quantity    int        `json:"quantity"`
	Status      string     `json:"status"` // PLANNED, IN_PROGRESS, COMPLETED, CANCELLED
	StartDate   *time.Time `json:"start_date"`
	EndDate     *time.Time `json:"end_date"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`
}

// Interfaces for Clean Architecture

type ProductionRepository interface {
	GetBOMForProduct(productID int) ([]BOM, error)
	GetMaterial(materialID int) (*Material, error)
	UpdateMaterialStock(materialID int, newStock float64) error
	CreateProductionBatch(batch *ProductionBatch) error
	// Tx-based execution for atomicity
	RunInTransaction(fn func(txRepo ProductionRepository) error) error
}

type ProductionUseCase interface {
	CalculateProduction(productID int, quantityToProduce int) (*ProductionBatch, error)
}
