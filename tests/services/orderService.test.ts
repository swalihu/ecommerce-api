import type { PrismaClient, Prisma } from '@prisma/client';
import { OrderService } from '../../src/services/orderService';
import { OrderRepository } from '../../src/repositories/orderRepository';

const makeProduct = (
  overrides: Partial<{
    id: string;
    sku: string;
    price: number;
    stockQuantity: number;
  }> = {}
) => ({
  id: 'prod-1',
  sku: 'SKU-001',
  price: 10,
  stockQuantity: 10,
  ...overrides,
});

const makeCartItem = (
  overrides: Partial<{
    id: string;
    userId: string;
    productId: string;
    quantity: number;
    product: any;
  }> = {}
) => ({
  id: 'cart-1',
  userId: 'user-1',
  productId: 'prod-1',
  quantity: 2,
  product: makeProduct(),
  ...overrides,
});

const p2025 = () => {
  const error = new Error('Record not found') as Prisma.PrismaClientKnownRequestError;
  error.code = 'P2025';
  return error;
};

describe('OrderService.placeOrder', () => {
  const mockTx = {
    product: { update: jest.fn() },
    order: { create: jest.fn() },
    cartItem: { deleteMany: jest.fn() },
  };
  const mockFindMany = jest.fn();
  const mockClient = {
    cartItem: { findMany: mockFindMany },
    $transaction: jest.fn().mockImplementation((cb: (tx: typeof mockTx) => unknown) => cb(mockTx)),
  } as unknown as PrismaClient;

  const repository = new OrderRepository(mockClient);
  const service = new OrderService(repository);

  beforeEach(() => {
    jest.clearAllMocks();
    mockTx.product.update.mockResolvedValue(undefined);
    mockTx.order.create.mockImplementation(({ data }: { data: any }) => ({
      id: 'order-1',
      userId: data.userId,
      total: data.total,
      status: data.status,
      items: (data.items?.create || []).map((item: any) => ({
        id: item.id,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        lineTotal: item.lineTotal,
      })),
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    mockTx.cartItem.deleteMany.mockResolvedValue({ count: 2 });
  });

  it('places an order atomically: deducts stock, creates order + items, clears cart', async () => {
    const cartItems = [
      makeCartItem({ quantity: 2, product: makeProduct({ price: 10, stockQuantity: 10 }) }),
    ];
    mockFindMany.mockResolvedValue(cartItems);

    const result = await service.placeOrder('user-1');

    // Stock deducted atomically (conditional update)
    expect(mockTx.product.update).toHaveBeenCalledWith({
      where: { id: 'prod-1', stockQuantity: { gte: 2 } },
      data: { stockQuantity: { decrement: 2 } },
    });
    // Order created with server-side total
    expect(mockTx.order.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 'user-1', total: 20, status: 'pending' }),
      })
    );
    // Cart cleared
    expect(mockTx.cartItem.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
    });

    expect(result.id).toBe('order-1');
    expect(result.status).toBe('pending');
    expect(result.total).toBe(20);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].productId).toBe('prod-1');
    expect(result.items[0].quantity).toBe(2);
    expect(result.items[0].unitPrice).toBe(10);
    expect(result.items[0].lineTotal).toBe(20);
  });

  it('rejects an empty cart', async () => {
    mockFindMany.mockResolvedValue([]);

    await expect(service.placeOrder('user-1')).rejects.toThrow(
      'Cannot place an order with an empty cart'
    );
    expect(mockTx.order.create).not.toHaveBeenCalled();
    expect(mockTx.cartItem.deleteMany).not.toHaveBeenCalled();
  });

  it('rejects insufficient stock and rolls back (no order, no cart clear)', async () => {
    const cartItems = [
      makeCartItem({ quantity: 100, product: makeProduct({ stockQuantity: 10 }) }),
    ];
    mockFindMany.mockResolvedValue(cartItems);
    mockTx.product.update.mockRejectedValue(p2025());

    await expect(service.placeOrder('user-1')).rejects.toThrow(/Insufficient stock/);
    expect(mockTx.order.create).not.toHaveBeenCalled();
    expect(mockTx.cartItem.deleteMany).not.toHaveBeenCalled();
  });

  it('calculates the total server-side from product prices and quantities', async () => {
    const cartItems = [
      makeCartItem({
        quantity: 2,
        product: makeProduct({ price: 7.5, stockQuantity: 10 }),
      }),
      makeCartItem({
        id: 'cart-2',
        productId: 'prod-2',
        quantity: 3,
        product: makeProduct({ id: 'prod-2', sku: 'SKU-002', price: 4, stockQuantity: 5 }),
      }),
    ];
    mockFindMany.mockResolvedValue(cartItems);

    const result = await service.placeOrder('user-1');

    // Total = 2*7.5 + 3*4 = 15 + 12 = 27
    expect(result.total).toBe(27);
    expect(mockTx.order.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ total: 27 }) })
    );
  });
});
