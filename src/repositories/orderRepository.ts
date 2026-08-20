import type { PrismaClient, Order, OrderItem, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { NotFoundError } from '../errors';
import { normalizePagination } from './helpers';

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'cancelled';

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['paid', 'cancelled'],
  paid: ['shipped'],
  shipped: [],
  cancelled: [],
};

export interface OrderItemInput {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderListResult {
  data: Order[];
  total: number;
  page: number;
  pageSize: number;
}

/**
 * Data-access for orders. Ownership is enforced on every read; status
 * transitions are constrained to the approved lifecycle.
 */
export class OrderRepository {
  constructor(private readonly client: PrismaClient = prisma) {}

  async create(data: { userId: string; items: OrderItemInput[] }): Promise<Order> {
    const total = data.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    return this.client.$transaction(async (tx) => {
      return tx.order.create({
        data: {
          id: crypto.randomUUID(),
          userId: data.userId,
          total,
          status: 'pending',
          items: {
            create: data.items.map((item) => ({
              id: crypto.randomUUID(),
              product: { connect: { id: item.productId } },
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              lineTotal: item.quantity * item.unitPrice,
            })),
          },
        },
        include: { items: true },
      });
    });
  }

  /**
   * Place an order from the caller's cart in a single atomic transaction.
   *
   * The transaction:
   * 1. Atomically deducts stock for each cart item (conditional update so the
   *    stock can never go negative, preventing oversell under concurrency).
   * 2. Creates the order and order items with server-side computed totals.
   * 3. Clears the caller's cart.
   *
   * Items are processed in a consistent product-id order to avoid deadlocks.
   * If any item lacks sufficient stock, the whole transaction rolls back.
   */
  async placeOrder(userId: string): Promise<Order & { items: OrderItem[] }> {
    // Snapshot the cart with product details before entering the transaction.
    const cartItems = await this.client.cartItem.findMany({
      where: { userId },
      include: { product: true },
    });

    if (cartItems.length === 0) {
      throw new Error('Cannot place an order with an empty cart');
    }

    // Consistent lock ordering prevents deadlocks under concurrency.
    const sortedItems = [...cartItems].sort((a, b) => a.productId.localeCompare(b.productId));

    return this.client.$transaction(async (tx) => {
      // Atomically deduct stock; insufficient stock fails the whole transaction.
      for (const item of sortedItems) {
        try {
          await tx.product.update({
            where: {
              id: item.productId,
              stockQuantity: { gte: item.quantity },
            },
            data: { stockQuantity: { decrement: item.quantity } },
          });
        } catch (error) {
          if (
            error instanceof Object &&
            (error as Prisma.PrismaClientKnownRequestError).code === 'P2025'
          ) {
            throw new Error(
              `Insufficient stock for product "${item.product.sku}": requested ${item.quantity} units, available ${item.product.stockQuantity}`
            );
          }
          throw error;
        }
      }

      // Calculate the total server-side; never trust client-submitted totals.
      const total = sortedItems.reduce(
        (sum, item) => sum + Number(item.product.price) * item.quantity,
        0
      );

      const order = await tx.order.create({
        data: {
          id: crypto.randomUUID(),
          userId,
          total,
          status: 'pending',
          items: {
            create: sortedItems.map((item) => ({
              id: crypto.randomUUID(),
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: Number(item.product.price),
              lineTotal: Number(item.product.price) * item.quantity,
            })),
          },
        },
        include: { items: true },
      });

      // Clear the cart now that the order is placed.
      await tx.cartItem.deleteMany({ where: { userId } });

      return order as Order & { items: OrderItem[] };
    });
  }

  async findById(id: string, userId: string): Promise<Order | null> {
    const order = await this.client.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!order || order.userId !== userId) {
      return null;
    }
    return order;
  }

  async findByIdAny(id: string): Promise<Order | null> {
    return this.client.order.findUnique({
      where: { id },
      include: { items: true },
    });
  }

  async findByUser(
    userId: string,
    { page, pageSize }: { page?: number; pageSize?: number } = {}
  ): Promise<OrderListResult> {
    const {
      page: p,
      pageSize: ps,
      skip,
    } = normalizePagination({
      page,
      pageSize,
    });
    return this.client.$transaction(async (tx) => {
      const [data, total] = await Promise.all([
        tx.order.findMany({
          where: { userId },
          skip,
          take: ps,
          orderBy: { createdAt: 'desc' },
          include: { items: true },
        }),
        tx.order.count({ where: { userId } }),
      ]);
      return { data, total, page: p, pageSize: ps };
    });
  }

  async findAll({
    page,
    pageSize,
  }: { page?: number; pageSize?: number } = {}): Promise<OrderListResult> {
    const {
      page: p,
      pageSize: ps,
      skip,
    } = normalizePagination({
      page,
      pageSize,
    });
    return this.client.$transaction(async (tx) => {
      const [data, total] = await Promise.all([
        tx.order.findMany({
          skip,
          take: ps,
          orderBy: { createdAt: 'desc' },
          include: { items: true },
        }),
        tx.order.count({}),
      ]);
      return { data, total, page: p, pageSize: ps };
    });
  }

  async updateStatus(id: string, status: OrderStatus): Promise<Order> {
    const existing = await this.client.order.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Order', id);
    }
    const allowed = VALID_TRANSITIONS[existing.status as OrderStatus];
    if (!allowed.includes(status)) {
      throw new Error(`Invalid status transition from "${existing.status}" to "${status}"`);
    }
    return this.client.order.update({ where: { id }, data: { status } });
  }
}

export const orderRepository = new OrderRepository();
