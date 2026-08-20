import type { PrismaClient } from '@prisma/client';
import type { OrderStatus } from '../../src/repositories/orderRepository';
import { OrderRepository } from '../../src/repositories/orderRepository';
import { NotFoundError } from '../../src/errors';

const makeOrder = (
  overrides: Partial<{
    id: string;
    userId: string;
    total: number;
    status: OrderStatus;
    createdAt: Date;
    items: Array<{
      id: string;
      productId: string;
      quantity: number;
      unitPrice: number;
      lineTotal: number;
      orderId: string;
    }>;
  }> = {}
) => ({
  id: 'order-1',
  userId: 'user-1',
  total: 19.98,
  status: 'pending',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  items: [],
  ...overrides,
});

const mockTxOrder = {
  create: jest.fn(),
  findUnique: jest.fn(),
  findMany: jest.fn(),
  count: jest.fn(),
  update: jest.fn(),
};

const mockTx = { order: mockTxOrder };

const mockPrisma = {
  $transaction: jest.fn().mockImplementation((cb: (tx: typeof mockTx) => unknown) => cb(mockTx)),
  order: mockTxOrder,
} as unknown as PrismaClient;

describe('OrderRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('creates an order with items in a transaction and computes the total', async () => {
      const repo = new OrderRepository(mockPrisma);
      const created = makeOrder({ total: 19.98 });
      mockTxOrder.create.mockResolvedValue(created);

      const result = await repo.create({
        userId: 'user-1',
        items: [{ productId: 'prod-1', quantity: 2, unitPrice: 9.99 }],
      });

      expect(mockTxOrder.create).toHaveBeenCalledWith({
        data: {
          id: expect.any(String),
          userId: 'user-1',
          total: 19.98,
          status: 'pending',
          items: {
            create: [
              {
                id: expect.any(String),
                product: { connect: { id: 'prod-1' } },
                quantity: 2,
                unitPrice: 9.99,
                lineTotal: 19.98,
              },
            ],
          },
        },
        include: { items: true },
      });
      expect(result).toEqual(created);
    });
  });

  describe('findById', () => {
    it('returns the order to its owner', async () => {
      const repo = new OrderRepository(mockPrisma);
      const order = makeOrder();
      mockTxOrder.findUnique.mockResolvedValue(order);

      const result = await repo.findById('order-1', 'user-1');

      expect(mockTxOrder.findUnique).toHaveBeenCalledWith({
        where: { id: 'order-1' },
        include: { items: true },
      });
      expect(result).toEqual(order);
    });

    it('returns null for another user', async () => {
      const repo = new OrderRepository(mockPrisma);
      mockTxOrder.findUnique.mockResolvedValue(makeOrder({ userId: 'user-1' }));

      const result = await repo.findById('order-1', 'user-2');

      expect(result).toBeNull();
    });

    it('returns null when not found', async () => {
      const repo = new OrderRepository(mockPrisma);
      mockTxOrder.findUnique.mockResolvedValue(null);

      const result = await repo.findById('missing', 'user-1');

      expect(result).toBeNull();
    });
  });

  describe('findByUser', () => {
    it("returns a paginated list of the user's orders", async () => {
      const repo = new OrderRepository(mockPrisma);
      const orders = [makeOrder(), makeOrder({ id: 'order-2' })];
      mockTxOrder.findMany.mockResolvedValue(orders);
      mockTxOrder.count.mockResolvedValue(2);

      const result = await repo.findByUser('user-1', { page: 1, pageSize: 20 });

      expect(mockTxOrder.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        skip: 0,
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: { items: true },
      });
      expect(mockTxOrder.count).toHaveBeenCalledWith({ where: { userId: 'user-1' } });
      expect(result).toEqual({ data: orders, total: 2, page: 1, pageSize: 20 });
    });
  });

  describe('findAll', () => {
    it('returns a paginated list of all orders', async () => {
      const repo = new OrderRepository(mockPrisma);
      const orders = [makeOrder(), makeOrder({ id: 'order-2', userId: 'user-2' })];
      mockTxOrder.findMany.mockResolvedValue(orders);
      mockTxOrder.count.mockResolvedValue(2);

      const result = await repo.findAll({ page: 2, pageSize: 10 });

      expect(mockTxOrder.findMany).toHaveBeenCalledWith({
        skip: 10,
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { items: true },
      });
      expect(result).toEqual({ data: orders, total: 2, page: 2, pageSize: 10 });
    });
  });

  describe('updateStatus', () => {
    it('transitions pending to paid', async () => {
      const repo = new OrderRepository(mockPrisma);
      const updated = makeOrder({ status: 'paid' });
      mockTxOrder.findUnique.mockResolvedValue(makeOrder({ status: 'pending' }));
      mockTxOrder.update.mockResolvedValue(updated);

      const result = await repo.updateStatus('order-1', 'paid');

      expect(mockTxOrder.update).toHaveBeenCalledWith({
        where: { id: 'order-1' },
        data: { status: 'paid' },
      });
      expect(result).toEqual(updated);
    });

    it('rejects invalid status transitions', async () => {
      const repo = new OrderRepository(mockPrisma);
      mockTxOrder.findUnique.mockResolvedValue(makeOrder({ status: 'shipped' }));

      await expect(repo.updateStatus('order-1', 'paid')).rejects.toThrow(
        /Invalid status transition/
      );
      expect(mockTxOrder.update).not.toHaveBeenCalled();
    });

    it('throws NotFoundError when the order does not exist', async () => {
      const repo = new OrderRepository(mockPrisma);
      mockTxOrder.findUnique.mockResolvedValue(null);

      await expect(repo.updateStatus('missing', 'paid')).rejects.toThrow(NotFoundError);
    });
  });
});
