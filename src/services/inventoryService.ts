import {
  productRepository,
  type ProductRepository,
} from "../repositories/productRepository";
import { NotFoundError } from "../errors";

export interface StockAdjustment {
  productId: string;
  delta: number; // positive = restock, negative = deduct
}

export class InventoryService {
  constructor(private readonly products: ProductRepository = productRepository) {}

  /**
   * Adjust stock by a delta (positive to restock, negative to deduct).
   * Stock can never go below zero; insufficient stock is rejected.
   */
  async adjustStock(productId: string, delta: number) {
    if (!Number.isFinite(delta) || delta === 0) {
      throw new Error("Delta must be a non-zero number");
    }

    const product = await this.products.findById(productId);
    if (!product) {
      throw new NotFoundError("Product", productId);
    }

    const newStock = product.stockQuantity + delta;
    if (newStock < 0) {
      throw new Error(
        `Insufficient stock for product "${product.sku}": requested ${-delta} units, available ${product.stockQuantity}`,
      );
    }

    return this.products.update(productId, { stockQuantity: newStock });
  }

  /**
   * Set absolute stock quantity (non-negative).
   */
  async setStock(productId: string, quantity: number) {
    if (!Number.isInteger(quantity) || quantity < 0) {
      throw new Error("Quantity must be a non-negative integer");
    }

    const product = await this.products.findById(productId);
    if (!product) {
      throw new NotFoundError("Product", productId);
    }

    return this.products.update(productId, { stockQuantity: quantity });
  }
}

export const inventoryService = new InventoryService();
