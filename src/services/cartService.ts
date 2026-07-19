import {
  cartRepository,
  type CartRepository,
} from "../repositories/cartRepository";
import {
  productRepository,
  type ProductRepository,
} from "../repositories/productRepository";
import { NotFoundError } from "../errors";

export interface CartLine {
  productId: string;
  product: {
    id: string;
    name: string;
    price: number;
    sku: string;
    stockQuantity: number;
  };
  quantity: number;
  lineTotal: number;
}

export interface Cart {
  userId: string;
  items: CartLine[];
  total: number;
}

export class CartService {
  constructor(
    private readonly cart: CartRepository = cartRepository,
    private readonly products: ProductRepository = productRepository,
  ) {}

  /**
   * List the caller's cart with current product details and pricing.
   *
   * Product price and stock are read fresh at read time so the cart always
   * reflects the current catalog state.
   */
  async list(userId: string): Promise<Cart> {
    const items = await this.cart.list(userId);

    const cartItems: CartLine[] = [];
    let total = 0;

    for (const item of items) {
      const product = item.product;
      const lineTotal = Number(product.price) * item.quantity;
      cartItems.push({
        productId: product.id,
        product: {
          id: product.id,
          name: product.name,
          price: Number(product.price),
          sku: product.sku,
          stockQuantity: product.stockQuantity,
        },
        quantity: item.quantity,
        lineTotal,
      });
      total += lineTotal;
    }

    return { userId, items: cartItems, total };
  }

  /**
   * Add a product to the cart, or increment an existing cart line.
   *
   * Re-checks that the product exists and that the requested quantity (added
   * to any already-queued quantity) does not exceed available stock.
   */
  async add(data: {
    userId: string;
    productId: string;
    quantity: number;
  }): Promise<Cart> {
    if (!Number.isInteger(data.quantity) || data.quantity < 1) {
      throw new Error("Quantity must be a positive integer");
    }

    const product = await this.products.findById(data.productId);
    if (!product) {
      throw new NotFoundError("Product", data.productId);
    }

    const existing = await this.cart.list(data.userId).then((items) =>
      items.find((i) => i.productId === data.productId),
    );
    const currentQuantity = existing ? existing.quantity : 0;
    const newQuantity = currentQuantity + data.quantity;

    if (newQuantity > product.stockQuantity) {
      throw new Error(
        `Insufficient stock for product "${product.sku}": requested ${newQuantity} units total, available ${product.stockQuantity}`,
      );
    }

    await this.cart.add({
      userId: data.userId,
      productId: data.productId,
      quantity: data.quantity,
    });

    return this.list(data.userId);
  }

  /**
   * Update a cart line quantity.
   *
   * Re-checks stock availability against the new total quantity.
   */
  async updateQuantity(data: {
    userId: string;
    productId: string;
    quantity: number;
  }): Promise<Cart> {
    if (!Number.isInteger(data.quantity) || data.quantity < 1) {
      throw new Error("Quantity must be a positive integer");
    }

    const product = await this.products.findById(data.productId);
    if (!product) {
      throw new NotFoundError("Product", data.productId);
    }

    if (data.quantity > product.stockQuantity) {
      throw new Error(
        `Insufficient stock for product "${product.sku}": requested ${data.quantity} units, available ${product.stockQuantity}`,
      );
    }

    await this.cart.updateQuantity(
      data.userId,
      data.productId,
      data.quantity,
    );

    return this.list(data.userId);
  }

  /**
   * Remove a product from the cart.
   */
  async remove(data: { userId: string; productId: string }): Promise<Cart> {
    await this.cart.remove(data.userId, data.productId);
    return this.list(data.userId);
  }
}

export const cartService = new CartService();
