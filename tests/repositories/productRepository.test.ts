import type { PrismaClient } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import { ProductRepository } from '../../src/repositories/productRepository';
import { AlreadyExistsError, NotFoundError } from '../../src/errors';

const makeProduct = (
  overrides: Partial<{
    id: string;
    name: string;
    description: string | null;
    price: number;
    sku: string;
    stockQuantity: number;
    categoryId: string;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
) => ({
  id: 'prod-1',
  name: 'Widget',
  description: null,
  price: 9.99,
  sku: 'SKU-001',
  stockQuantity: 10,
  categoryId: 'cat-1',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
});

const mockProduct = {
  findMany: jest.fn(),
  count: jest.fn(),
  create: jest.fn(),
  findUnique: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

const mockPrisma = {
  product: mockProduct,
  $transaction: jest.fn(),
} as unknown as PrismaClient;

describe('ProductRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('list', () => {
    it('returns a bounded, paginated, filtered list with a total', async () => {
      const repo = new ProductRepository(mockPrisma);
      const products = [makeProduct(), makeProduct({ id: 'prod-2', sku: 'SKU-002' })];
      mockProduct.findMany.mockResolvedValue(products);
      mockProduct.count.mockResolvedValue(2);
      (mockPrisma.$transaction as jest.Mock).mockImplementation(
        (promises: Array<Promise<unknown>>) => Promise.all(promises)
      );

      const result = await repo.list({ categoryId: 'cat-1', page: 2, pageSize: 50 });

      expect(mockProduct.findMany).toHaveBeenCalledWith({
        where: { categoryId: 'cat-1' },
        skip: 50,
        take: 50,
        orderBy: { createdAt: 'desc' },
      });
      expect(mockProduct.count).toHaveBeenCalledWith({ where: { categoryId: 'cat-1' } });
      expect(result).toEqual({
        data: products,
        total: 2,
        page: 2,
        pageSize: 50,
      });
    });

    it('caps pageSize at the maximum', async () => {
      const repo = new ProductRepository(mockPrisma);
      mockProduct.findMany.mockResolvedValue([]);
      mockProduct.count.mockResolvedValue(0);
      (mockPrisma.$transaction as jest.Mock).mockImplementation(
        (promises: Array<Promise<unknown>>) => Promise.all(promises)
      );

      await repo.list({ pageSize: 999 });

      expect(mockProduct.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 100 }));
    });
  });

  describe('create', () => {
    it('creates and returns a product', async () => {
      const repo = new ProductRepository(mockPrisma);
      const input = {
        name: 'Widget',
        price: 9.99,
        sku: 'SKU-001',
        stockQuantity: 10,
        categoryId: 'cat-1',
      };
      const created = makeProduct();
      mockProduct.create.mockResolvedValue(created);

      const result = await repo.create(input);

      expect(mockProduct.create).toHaveBeenCalledWith({
        data: {
          id: expect.any(String),
          name: input.name,
          description: undefined,
          price: input.price,
          sku: input.sku,
          stockQuantity: input.stockQuantity,
          categoryId: input.categoryId,
        },
      });
      expect(result).toEqual(created);
    });

    it('throws AlreadyExistsError when SKU is taken (P2002)', async () => {
      const repo = new ProductRepository(mockPrisma);
      const p2002 = new Error('Unique constraint') as Prisma.PrismaClientKnownRequestError;
      p2002.code = 'P2002';
      mockProduct.create.mockRejectedValue(p2002);

      await expect(
        repo.create({
          name: 'Widget',
          price: 9.99,
          sku: 'SKU-001',
          stockQuantity: 10,
          categoryId: 'cat-1',
        })
      ).rejects.toThrow(AlreadyExistsError);
    });
  });

  describe('findById', () => {
    it('returns the product when found', async () => {
      const repo = new ProductRepository(mockPrisma);
      const product = makeProduct();
      mockProduct.findUnique.mockResolvedValue(product);

      const result = await repo.findById('prod-1');

      expect(mockProduct.findUnique).toHaveBeenCalledWith({ where: { id: 'prod-1' } });
      expect(result).toEqual(product);
    });

    it('returns null when not found', async () => {
      const repo = new ProductRepository(mockPrisma);
      mockProduct.findUnique.mockResolvedValue(null);

      const result = await repo.findById('missing');

      expect(result).toBeNull();
    });
  });

  describe('findBySku', () => {
    it('returns the product when found', async () => {
      const repo = new ProductRepository(mockPrisma);
      const product = makeProduct();
      mockProduct.findUnique.mockResolvedValue(product);

      const result = await repo.findBySku('SKU-001');

      expect(mockProduct.findUnique).toHaveBeenCalledWith({ where: { sku: 'SKU-001' } });
      expect(result).toEqual(product);
    });
  });

  describe('update', () => {
    it('updates and returns the product when it exists', async () => {
      const repo = new ProductRepository(mockPrisma);
      const existing = makeProduct();
      const updated = makeProduct({ price: 19.99 });
      mockProduct.findUnique.mockResolvedValue(existing);
      mockProduct.update.mockResolvedValue(updated);

      const result = await repo.update('prod-1', { price: 19.99 });

      expect(mockProduct.update).toHaveBeenCalledWith({
        where: { id: 'prod-1' },
        data: { price: 19.99 },
      });
      expect(result).toEqual(updated);
    });

    it('throws NotFoundError when it does not exist', async () => {
      const repo = new ProductRepository(mockPrisma);
      mockProduct.findUnique.mockResolvedValue(null);

      await expect(repo.update('missing', { name: 'X' })).rejects.toThrow(NotFoundError);
      expect(mockProduct.update).not.toHaveBeenCalled();
    });

    it('throws AlreadyExistsError when the new SKU is taken (P2002)', async () => {
      const repo = new ProductRepository(mockPrisma);
      mockProduct.findUnique.mockResolvedValue(makeProduct());
      const p2002 = new Error('Unique constraint') as Prisma.PrismaClientKnownRequestError;
      p2002.code = 'P2002';
      mockProduct.update.mockRejectedValue(p2002);

      await expect(repo.update('prod-1', { sku: 'SKU-002' })).rejects.toThrow(AlreadyExistsError);
    });
  });

  describe('delete', () => {
    it('deletes the product when it exists', async () => {
      const repo = new ProductRepository(mockPrisma);
      const product = makeProduct();
      mockProduct.findUnique.mockResolvedValue(product);
      mockProduct.delete.mockResolvedValue(product);

      const result = await repo.delete('prod-1');

      expect(mockProduct.delete).toHaveBeenCalledWith({ where: { id: 'prod-1' } });
      expect(result).toEqual(product);
    });

    it('throws NotFoundError when it does not exist', async () => {
      const repo = new ProductRepository(mockPrisma);
      mockProduct.findUnique.mockResolvedValue(null);

      await expect(repo.delete('missing')).rejects.toThrow(NotFoundError);
    });
  });
});
