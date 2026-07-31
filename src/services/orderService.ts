import { OrderItem } from "@prisma/client";
import {
  type OrderRepository,
  type OrderListResult,
} from "../repositories/orderRepository";

export interface PlacedOrder {
  id: string;
  userId: string;
  status: string;
  total: number;
  items: Array<{
    id: string;
    productId: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderSummary {
  id: string;
  status: string;
  total: number;
  itemCount: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Order business logic.
 *
 * Order placement is transaction-safe: stock deduction, order creation, and
 * cart clearing happen in a single database transaction so the stock can never
 * be oversold and the cart is only cleared once the order is persisted.
 */
export class OrderService {
  constructor(private readonly orderRepository: OrderRepository) {}

  /**
   * Place an order from the caller's cart.
   *
   * Stock is deducted atomically; insufficient stock rejects the order and
   * leaves the cart intact. Totals are computed server-side.
   */
  async placeOrder(userId: string): Promise<PlacedOrder> {
    const order = await this.orderRepository.placeOrder(userId);
    return {
      id: order.id,
      userId: order.userId,
      status: order.status,
      total: Number(order.total),
      items: order.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        lineTotal: Number(item.lineTotal),
      })),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }

  /**
   * List the caller's orders, paginated. Customers see only their own orders.
   */
  async listOrders(
    userId: string,
    { page, pageSize }: { page?: number; pageSize?: number },
  ): Promise<OrderListResult> {
    return this.orderRepository.findByUser(userId, { page, pageSize });
  }

  /**
   * Get a single order owned by the caller. Returns null if not found or not
   * owned by the caller.
   */
  async getOrder(id: string, userId: string) {
    return this.orderRepository.findById(id, userId);
  }

  /**
   * Get a single order by id, regardless of owner (admin use).
   */
  async getOrderAny(id: string) {
    return this.orderRepository.findByIdAny(id);
  }

  /**
   * Update an order's status (admin only).
   *
   * Only valid transitions are allowed: pending → paid/shipped/cancelled,
   * paid → shipped. Invalid transitions are rejected.
   */
  async updateOrderStatus(id: string, status: string) {
    return this.orderRepository.updateStatus(id, status as any);
  }
}
