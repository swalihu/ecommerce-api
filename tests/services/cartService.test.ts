import { CartService } from "../../src/services/cartService";
import { NotFoundError } from "../../src/errors";

const makeProduct = (overrides: Partial<{
  id: string;
  name: string;
  price: number;
  sku: string;
  stockQuantity: number;
}> = {}) => ({
  id: "prod-1",
  name: "Widget",
  price: 9.99,
  sku: "SKU-001",
  stockQuantity: 10,
  ...overrides,
});

const makeCartItem = (overrides: Partial<{
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  product: any;
  createdAt: Date;
  updatedAt: Date;
}> = {}) => ({
  id: "cart-1",
  userId: "user-1",
  productId: "prod-1",
  quantity: 2,
  product: makeProduct(),
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
  ...overrides,
});

describe("CartService", () => {
  const cart = {
    list: jest.fn(),
    add: jest.fn(),
    updateQuantity: jest.fn(),
    remove: jest.fn(),
  };
  const products = {
    findById: jest.fn(),
  };

  const repo: any = { cart, product: products };
  const service = new CartService(repo.cart, repo.product);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("list", () => {
    it("returns the user's cart with product details and totals", async () => {
      const items = [
        makeCartItem({ quantity: 2, product: makeProduct({ price: 10, stockQuantity: 100 }) }),
      ];
      cart.list.mockResolvedValue(items);

      const result = await service.list("user-1");

      expect(cart.list).toHaveBeenCalledWith("user-1");
      expect(result.userId).toBe("user-1");
      expect(result.items).toHaveLength(1);
      expect(result.items[0].quantity).toBe(2);
      expect(result.items[0].lineTotal).toBe(20);
      expect(result.total).toBe(20);
      expect(result.items[0].product.stockQuantity).toBe(100);
    });

    it("returns an empty cart with zero total", async () => {
      cart.list.mockResolvedValue([]);

      const result = await service.list("user-1");

      expect(result.items).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe("add", () => {
    it("adds a new product to the cart", async () => {
      const product = makeProduct({ stockQuantity: 10 });
      products.findById.mockResolvedValue(product);
      cart.list.mockResolvedValueOnce([]); // no existing line
      cart.list.mockResolvedValue([
        makeCartItem({ quantity: 3, product }),
      ]);
      cart.add.mockResolvedValue(makeCartItem({ quantity: 3 }));

      const result = await service.add({
        userId: "user-1",
        productId: "prod-1",
        quantity: 3,
      });

      expect(cart.add).toHaveBeenCalledWith({
        userId: "user-1",
        productId: "prod-1",
        quantity: 3,
      });
      expect(result.total).toBeGreaterThan(0);
    });

    it("increments an existing cart line", async () => {
      const product = makeProduct({ stockQuantity: 10 });
      products.findById.mockResolvedValue(product);
      cart.list.mockResolvedValue([
        makeCartItem({ quantity: 2 }),
      ]);
      cart.add.mockResolvedValue(makeCartItem({ quantity: 3 }));

      const result = await service.add({
        userId: "user-1",
        productId: "prod-1",
        quantity: 1,
      });

      expect(cart.add).toHaveBeenCalledWith({
        userId: "user-1",
        productId: "prod-1",
        quantity: 1,
      });
      expect(result.total).toBeGreaterThan(0);
    });

    it("rejects non-positive quantity", async () => {
      await expect(
        service.add({ userId: "user-1", productId: "prod-1", quantity: 0 }),
      ).rejects.toThrow("Quantity must be a positive integer");
      expect(cart.add).not.toHaveBeenCalled();
    });

    it("rejects unknown product", async () => {
      products.findById.mockResolvedValue(null);

      await expect(
        service.add({ userId: "user-1", productId: "missing", quantity: 1 }),
      ).rejects.toThrow(NotFoundError);
      expect(cart.add).not.toHaveBeenCalled();
    });

    it("rejects when total quantity exceeds stock", async () => {
      const product = makeProduct({ stockQuantity: 3 });
      products.findById.mockResolvedValue(product);
      cart.list.mockResolvedValue([
        makeCartItem({ quantity: 2 }),
      ]);

      await expect(
        service.add({ userId: "user-1", productId: "prod-1", quantity: 2 }),
      ).rejects.toThrow(/Insufficient stock/);
      expect(cart.add).not.toHaveBeenCalled();
    });

    it("allows adding up to available stock", async () => {
      const product = makeProduct({ stockQuantity: 5 });
      products.findById.mockResolvedValue(product);
      cart.list.mockResolvedValue([
        makeCartItem({ quantity: 2 }),
      ]);
      cart.add.mockResolvedValue(makeCartItem({ quantity: 3 }));

      await service.add({
        userId: "user-1",
        productId: "prod-1",
        quantity: 3,
      });

      expect(cart.add).toHaveBeenCalled();
    });
  });

  describe("updateQuantity", () => {
    it("updates the quantity when within stock", async () => {
      const product = makeProduct({ stockQuantity: 10 });
      products.findById.mockResolvedValue(product);
      cart.updateQuantity.mockResolvedValue(makeCartItem({ quantity: 5 }));

      const result = await service.updateQuantity({
        userId: "user-1",
        productId: "prod-1",
        quantity: 5,
      });

      expect(cart.updateQuantity).toHaveBeenCalledWith(
        "user-1",
        "prod-1",
        5,
      );
      expect(result.total).toBeGreaterThan(0);
    });

    it("rejects exceeding stock", async () => {
      const product = makeProduct({ stockQuantity: 3 });
      products.findById.mockResolvedValue(product);

      await expect(
        service.updateQuantity({
          userId: "user-1",
          productId: "prod-1",
          quantity: 5,
        }),
      ).rejects.toThrow(/Insufficient stock/);
      expect(cart.updateQuantity).not.toHaveBeenCalled();
    });

    it("rejects non-positive quantity", async () => {
      await expect(
        service.updateQuantity({ userId: "user-1", productId: "prod-1", quantity: 0 }),
      ).rejects.toThrow("Quantity must be a positive integer");
    });
  });

  describe("remove", () => {
    it("removes a cart line", async () => {
      cart.remove.mockResolvedValue(makeCartItem());

      const result = await service.remove({
        userId: "user-1",
        productId: "prod-1",
      });

      expect(cart.remove).toHaveBeenCalledWith("user-1", "prod-1");
      expect(result.total).toBeGreaterThanOrEqual(0);
    });
  });
});
