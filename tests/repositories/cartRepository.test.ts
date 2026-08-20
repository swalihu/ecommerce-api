import type { PrismaClient } from '@prisma/client';
import { CartRepository } from '../../src/repositories/cartRepository';
import { NotFoundError } from '../../src/errors';

const makeCartItem = (
  overrides: Partial<{
    id: string;
    userId: string;
    productId: string;
    quantity: number;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
) => ({
  id: 'cart-1',
  userId: 'user-1',
  productId: 'prod-1',
  quantity: 2,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
});

const mockCartItem = {
  findFirst: jest.fn(),
  findUnique: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  findMany: jest.fn(),
  delete: jest.fn(),
};

const mockPrisma = { cartItem: mockCartItem } as unknown as PrismaClient;

describe('CartRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('list', () => {
    it("returns the caller's cart items with products, scoped by user", async () => {
      const repo = new CartRepository(mockPrisma);
      const items = [
        makeCartItem({ userId: 'user-1' }),
        makeCartItem({ id: 'cart-2', userId: 'user-1' }),
      ];
      mockCartItem.findMany.mockResolvedValue(items);

      const result = await repo.list('user-1');

      expect(mockCartItem.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        include: { product: true },
        orderBy: { updatedAt: 'desc' },
      });
      expect(result).toEqual(items);
      expect(result.every((i) => i.userId === 'user-1')).toBe(true);
    });
  });

  describe('add', () => {
    it('creates a new cart line when none exists', async () => {
      const repo = new CartRepository(mockPrisma);
      const created = makeCartItem();
      mockCartItem.findUnique.mockResolvedValue(null);
      mockCartItem.create.mockResolvedValue(created);

      const result = await repo.add({ userId: 'user-1', productId: 'prod-1', quantity: 3 });

      expect(mockCartItem.create).toHaveBeenCalledWith({
        data: {
          id: expect.any(String),
          userId: 'user-1',
          productId: 'prod-1',
          quantity: 3,
        },
      });
      expect(result).toEqual(created);
    });

    it('increments quantity when the line already exists', async () => {
      const repo = new CartRepository(mockPrisma);
      const existing = makeCartItem({ quantity: 2 });
      const updated = makeCartItem({ quantity: 5 });
      mockCartItem.findFirst.mockResolvedValue(existing);
      mockCartItem.update.mockResolvedValue(updated);

      const result = await repo.add({ userId: 'user-1', productId: 'prod-1', quantity: 3 });

      expect(mockCartItem.update).toHaveBeenCalledWith({
        where: { id: 'cart-1' },
        data: { quantity: 5 },
      });
      expect(result).toEqual(updated);
      expect(mockCartItem.create).not.toHaveBeenCalled();
    });
  });

  describe('updateQuantity', () => {
    it('updates the quantity when the line exists', async () => {
      const repo = new CartRepository(mockPrisma);
      const existing = makeCartItem({ quantity: 2 });
      const updated = makeCartItem({ quantity: 7 });
      mockCartItem.findFirst.mockResolvedValue(existing);
      mockCartItem.update.mockResolvedValue(updated);

      const result = await repo.updateQuantity('user-1', 'prod-1', 7);

      expect(mockCartItem.update).toHaveBeenCalledWith({
        where: { id: 'cart-1' },
        data: { quantity: 7 },
      });
      expect(result).toEqual(updated);
    });

    it('throws NotFoundError when the line does not exist', async () => {
      const repo = new CartRepository(mockPrisma);
      mockCartItem.findFirst.mockResolvedValue(null);

      await expect(repo.updateQuantity('user-1', 'missing', 1)).rejects.toThrow(NotFoundError);
      expect(mockCartItem.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('removes the line when it exists', async () => {
      const repo = new CartRepository(mockPrisma);
      const existing = makeCartItem();
      mockCartItem.findFirst.mockResolvedValue(existing);
      mockCartItem.delete.mockResolvedValue(existing);

      const result = await repo.remove('user-1', 'prod-1');

      expect(mockCartItem.delete).toHaveBeenCalledWith({
        where: { id: 'cart-1' },
      });
      expect(result).toEqual(existing);
    });

    it('throws NotFoundError when the line does not exist', async () => {
      const repo = new CartRepository(mockPrisma);
      mockCartItem.findFirst.mockResolvedValue(null);

      await expect(repo.remove('user-1', 'missing')).rejects.toThrow(NotFoundError);
      expect(mockCartItem.delete).not.toHaveBeenCalled();
    });
  });
});
