import { ProductService } from '../../src/services/productService';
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

const makeCategory = (
  overrides: Partial<{
    id: string;
    name: string;
  }> = {}
) => ({
  id: 'cat-1',
  name: 'Electronics',
  ...overrides,
});

describe('ProductService', () => {
  const products = {
    create: jest.fn(),
    findById: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findBySku: jest.fn(),
  };
  const categories = {
    findById: jest.fn(),
  };

  const repo: any = {
    product: products,
    category: categories,
  };

  const service = new ProductService(repo.product, repo.category);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('creates a product when inputs are valid', async () => {
      products.findBySku.mockResolvedValue(null);
      categories.findById.mockResolvedValue(makeCategory());
      products.create.mockResolvedValue(makeProduct());

      const result = await service.create({
        name: 'Widget',
        price: 9.99,
        sku: 'SKU-001',
        stockQuantity: 10,
        categoryId: 'cat-1',
      });

      expect(products.create).toHaveBeenCalledWith({
        name: 'Widget',
        description: undefined,
        price: 9.99,
        sku: 'SKU-001',
        stockQuantity: 10,
        categoryId: 'cat-1',
      });
      expect(result).toEqual(makeProduct());
    });

    it('rejects negative price', async () => {
      await expect(
        service.create({
          name: 'Widget',
          price: -1,
          sku: 'SKU-001',
          stockQuantity: 10,
          categoryId: 'cat-1',
        })
      ).rejects.toThrow();
      expect(products.create).not.toHaveBeenCalled();
    });

    it('rejects duplicate SKU', async () => {
      products.findBySku.mockResolvedValue(makeProduct());

      await expect(
        service.create({
          name: 'Widget',
          price: 9.99,
          sku: 'SKU-001',
          stockQuantity: 10,
          categoryId: 'cat-1',
        })
      ).rejects.toThrow(AlreadyExistsError);
      expect(products.create).not.toHaveBeenCalled();
    });

    it('rejects unknown category', async () => {
      products.findBySku.mockResolvedValue(null);
      categories.findById.mockResolvedValue(null);

      await expect(
        service.create({
          name: 'Widget',
          price: 9.99,
          sku: 'SKU-001',
          stockQuantity: 10,
          categoryId: 'cat-1',
        })
      ).rejects.toThrow(NotFoundError);
      expect(products.create).not.toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('returns the product when found', async () => {
      const product = makeProduct();
      products.findById.mockResolvedValue(product);

      const result = await service.findById('prod-1');

      expect(products.findById).toHaveBeenCalledWith('prod-1');
      expect(result).toEqual(product);
    });

    it('returns null when not found', async () => {
      products.findById.mockResolvedValue(null);

      const result = await service.findById('missing');

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('updates a product when it exists', async () => {
      const existing = makeProduct();
      const updated = makeProduct({ price: 19.99 });
      products.findById.mockResolvedValue(existing);
      products.update.mockResolvedValue(updated);

      const result = await service.update('prod-1', { price: 19.99 });

      expect(products.update).toHaveBeenCalledWith('prod-1', { price: 19.99 });
      expect(result).toEqual(updated);
    });

    it('rejects unknown product', async () => {
      products.findById.mockResolvedValue(null);

      await expect(service.update('missing', { price: 19.99 })).rejects.toThrow(NotFoundError);
    });

    it('rejects duplicate SKU on update', async () => {
      const existing = makeProduct({ sku: 'SKU-001' });
      products.findById.mockResolvedValue(existing);
      products.findBySku.mockResolvedValue(makeProduct({ sku: 'SKU-002' }));

      await expect(service.update('prod-1', { sku: 'SKU-002' })).rejects.toThrow(
        AlreadyExistsError
      );
    });
  });

  describe('delete', () => {
    it('deletes a product when it exists', async () => {
      const existing = makeProduct();
      products.findById.mockResolvedValue(existing);
      products.delete.mockResolvedValue(existing);

      const result = await service.delete('prod-1');

      expect(products.delete).toHaveBeenCalledWith('prod-1');
      expect(result).toEqual(existing);
    });

    it('rejects unknown product', async () => {
      products.findById.mockResolvedValue(null);

      await expect(service.delete('missing')).rejects.toThrow(NotFoundError);
    });
  });
});
