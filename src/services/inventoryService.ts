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
   *
   * The update is performed with a single atomic conditional statement so that
   * concurrent deductions cannot oversell beyond available stock. The
   * WHERE clause only matches when the resulting stock would stay non-negative;
   * if it would not, zero rows are updated and we report insufficient stock.
   */
  async adjustStock(productId: string, delta: number) {
    if (!Number.isFinite(delta) || delta === 0) {
      throw new Error("Delta must be a non-zero number");
    }

    const product = await this.products.findById(productId);
    if (!product) {
      throw new NotFoundError("Product", productId);
    }

    const result = await this.products.$queryRawUnsafe<
      Array<{ stock_quantity: number }>
    >(
      `UPDATE "products"
       SET "stock_quantity" = "stock_quantity" + $1,
           "updated_at" = CURRENT_TIMESTAMP
       WHERE "id" = $2
         AND ("stock_quantity" + $1) >= 0
       RETURNING "stock_quantity"`,
      delta,
      productId,
    );

    if (result.length === 0) {
      throw new Error(
        `Insufficient stock for product "${product.sku}": requested ${-delta} units, available ${product.stockQuantity}`,
      );
    }

    const newStock = result[0].stock_quantity;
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
