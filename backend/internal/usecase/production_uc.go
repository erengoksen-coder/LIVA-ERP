package usecase

import (
	"errors"
	"fmt"
	"liva-erp/internal/domain"
	"time"
)

// productionUseCase struct implements the domain.ProductionUseCase interface.
type productionUseCase struct {
	repo domain.ProductionRepository
}

// NewProductionUseCase creates a new instance of Production UseCase.
func NewProductionUseCase(repo domain.ProductionRepository) domain.ProductionUseCase {
	return &productionUseCase{
		repo: repo,
	}
}

// CalculateProduction calculates BOM required for the product amount, checks stock,
// deducts stock, and creates a ProductionBatch, all within a transaction.
func (uc *productionUseCase) CalculateProduction(productID int, quantityToProduce int) (*domain.ProductionBatch, error) {
	if quantityToProduce <= 0 {
		return nil, errors.New("quantity must be greater than zero")
	}

	var createdBatch *domain.ProductionBatch

	// Using the repository's transaction wrapper for atomicity.
	err := uc.repo.RunInTransaction(func(txRepo domain.ProductionRepository) error {
		// 1. Get the Bill of Materials (BOM) for the Product
		boms, err := txRepo.GetBOMForProduct(productID)
		if err != nil {
			return fmt.Errorf("failed to get BOM: %w", err)
		}
		if len(boms) == 0 {
			return errors.New("no BOM defined for this product")
		}

		// 2. Iterate through BOM, calculate total requirement, check and update stock
		for _, item := range boms {
			totalRequired := item.QuantityRequired * float64(quantityToProduce)

			material, err := txRepo.GetMaterial(item.MaterialID)
			if err != nil {
				return fmt.Errorf("failed to fetch material %d: %w", item.MaterialID, err)
			}

			// 3. Stock Check
			if material.StockQuantity < totalRequired {
				return fmt.Errorf("insufficient stock for material '%s' (Required: %.2f %s, Available: %.2f %s)",
					material.Name, totalRequired, material.Unit, material.StockQuantity, material.Unit)
			}

			// 4. Stock Deduction
			newStock := material.StockQuantity - totalRequired
			err = txRepo.UpdateMaterialStock(material.ID, newStock)
			if err != nil {
				return fmt.Errorf("failed to deduct stock for %s: %w", material.Name, err)
			}
		}

		// 5. Create Production Batch record
		newBatch := &domain.ProductionBatch{
			BatchNumber: fmt.Sprintf("PRD-%d-%d", productID, time.Now().Unix()),
			ProductID:   productID,
			Quantity:    quantityToProduce,
			Status:      "PLANNED",
		}

		err = txRepo.CreateProductionBatch(newBatch)
		if err != nil {
			return fmt.Errorf("failed to create production batch: %w", err)
		}

		createdBatch = newBatch
		return nil
	})

	if err != nil {
		return nil, err
	}

	return createdBatch, nil
}
