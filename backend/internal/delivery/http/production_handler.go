package http

import (
	"liva-erp/internal/domain"
	"strconv"

	"github.com/gofiber/fiber/v2"
)

type ProductionHandler struct {
	uc domain.ProductionUseCase
}

func NewProductionHandler(app *fiber.App, uc domain.ProductionUseCase) {
	handler := &ProductionHandler{
		uc: uc,
	}

	// Group: /api/v1/production
	route := app.Group("/api/v1/production")
	route.Post("/calculate", handler.CalculateProduction)
}

func (h *ProductionHandler) CalculateProduction(c *fiber.Ctx) error {
	type RequestBody struct {
		ProductID         int `json:"product_id"`
		QuantityToProduce int `json:"quantity"`
	}

	var req RequestBody
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Cannot parse JSON body",
		})
	}

	batch, err := h.uc.CalculateProduction(req.ProductID, req.QuantityToProduce)
	if err != nil {
		// Log error here (Antigravity approach: keep it fast)
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.Status(fiber.StatusCreated).JSON(fiber.Map{
		"message": "Production batch created and materials deducted",
		"data":    batch,
	})
}
