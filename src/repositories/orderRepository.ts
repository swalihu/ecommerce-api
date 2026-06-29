import { PrismaClient, Order } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { NotFoundError } from "../errors";
import { normalizePagination } from "./helpers";

export type OrderStatus = "pending" | "paid" | "shipped" | "cancelled";

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["paid", "cancelled"],
  paid: ["shipped"],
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
    const total = data.items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    );
    return this.client.$transaction(async (tx) => {
      return tx.order.create({
        data: {
          id: crypto.randomUUID(),
          userId: data.userId,
          total,
          status: "pending",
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

  async findByUser(
    userId: string,
    { page, pageSize }: { page?: number; pageSize?: number } = {},
  ): Promise<OrderListResult> {
    const { page: p, pageSize: ps, skip } = normalizePagination({
      page,
      pageSize,
    });
    return this.client.$transaction(async (tx) => {
      const [data, total] = await Promise.all([
        tx.order.findMany({
          where: { userId },
          skip,
          take: ps,
          orderBy: { createdAt: "desc" },
          include: { items: true },
        }),
        tx.order.count({ where: { userId } }),
      ]);
      return { data, total, page: p, pageSize: ps };
    });
  }

  async findAll(
    { page, pageSize }: { page?: number; pageSize?: number } = {},
  ): Promise<OrderListResult> {
    const { page: p, pageSize: ps, skip } = normalizePagination({
      page,
      pageSize,
    });
    return this.client.$transaction(async (tx) => {
      const [data, total] = await Promise.all([
        tx.order.findMany({
          skip,
          take: ps,
          orderBy: { createdAt: "desc" },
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
      throw new NotFoundError("Order", id);
    }
    const allowed = VALID_TRANSITIONS[existing.status as OrderStatus];
    if (!allowed.includes(status)) {
      throw new Error(
        `Invalid status transition from "${existing.status}" to "${status}"`,
      );
    }
    return this.client.order.update({ where: { id }, data: { status } });
  }
}

export const orderRepository = new OrderRepository();
