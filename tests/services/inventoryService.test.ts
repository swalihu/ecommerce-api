import { InventoryService } from "../../src/services/inventoryService";
import { NotFoundError } from "../../src/errors";

const makeProduct = (overrides: Partial<{
  id: string;
  name: string;
  sku: string;
  stockQuantity: number;
}> = {}) => ({
  id: "prod-1",
  name: "Widget",
  sku: "SKU-001",
  stockQuantity: 10,
  ...overrides,
});

describe("InventoryService", () => {
  const products = {
    findById: jest.fn(),
    update: jest.fn(),
    $queryRawUnsafe: jest.fn(),
  };

  const repo: any = { product: products };
  const service = new InventoryService(repo.product);

  beforeEach(() => {
    jest.clearAllMocks();
    products.$queryRawUnsafe.mockResolvedValue([]);
  });

  describe("adjustStock", () => {
    it("deducts stock when sufficient quantity is available", async () => {
      const existing = makeProduct({ stockQuantity: 10 });
      const updated = makeProduct({ stockQuantity: 7 });
      products.findById.mockResolvedValue(existing);
      products.update.mockResolvedValue(updated);
      products.$queryRawUnsafe.mockResolvedValue([{ stock_quantity: 7 }]);

      const result = await service.adjustStock("prod-1", -3);

      expect(products.update).toHaveBeenCalledWith("prod-1", {
        stockQuantity: 7,
      });
      expect(result).toEqual(updated);
    });

    it("adds stock when restocking", async () => {
      const existing = makeProduct({ stockQuantity: 10 });
      const updated = makeProduct({ stockQuantity: 15 });
      products.findById.mockResolvedValue(existing);
      products.update.mockResolvedValue(updated);
      products.$queryRawUnsafe.mockResolvedValue([{ stock_quantity: 15 }]);

      const result = await service.adjustStock("prod-1", 5);

      expect(products.update).toHaveBeenCalledWith("prod-1", {
        stockQuantity: 15,
      });
      expect(result).toEqual(updated);
    });

    it("rejects deduction that would make stock negative", async () => {
      const existing = makeProduct({ stockQuantity: 2 });
      products.findById.mockResolvedValue(existing);

      await expect(service.adjustStock("prod-1", -5)).rejects.toThrow(
        /Insufficient stock/,
      );
      expect(products.update).not.toHaveBeenCalled();
    });

    it("rejects deduction to exactly below zero boundary", async () => {
      const existing = makeProduct({ stockQuantity: 3 });
      products.findById.mockResolvedValue(existing);

      await expect(service.adjustStock("prod-1", -4)).rejects.toThrow(
        /Insufficient stock/,
      );
      expect(products.update).not.toHaveBeenCalled();
    });

    it("allows deduction to exactly zero", async () => {
      const existing = makeProduct({ stockQuantity: 3 });
      const updated = makeProduct({ stockQuantity: 0 });
      products.findById.mockResolvedValue(existing);
      products.update.mockResolvedValue(updated);
      products.$queryRawUnsafe.mockResolvedValue([{ stock_quantity: 0 }]);

      const result = await service.adjustStock("prod-1", -3);

      expect(result).toEqual(updated);
    });

    it("rejects unknown product", async () => {
      products.findById.mockResolvedValue(null);

      await expect(
        service.adjustStock("missing", -1),
      ).rejects.toThrow(NotFoundError);
    });

    it("rejects zero delta", async () => {
      await expect(service.adjustStock("prod-1", 0)).rejects.toThrow(
        "Delta must be a non-zero number",
      );
    });
  });

  describe("setStock", () => {
    it("sets stock to a non-negative quantity", async () => {
      const existing = makeProduct({ stockQuantity: 10 });
      const updated = makeProduct({ stockQuantity: 100 });
      products.findById.mockResolvedValue(existing);
      products.update.mockResolvedValue(updated);

      const result = await service.setStock("prod-1", 100);

      expect(products.update).toHaveBeenCalledWith("prod-1", {
        stockQuantity: 100,
      });
      expect(result).toEqual(updated);
    });

    it("rejects negative quantity", async () => {
      await expect(service.setStock("prod-1", -1)).rejects.toThrow(
        "Quantity must be a non-negative integer",
      );
    });

    it("rejects non-integer quantity", async () => {
      await expect(service.setStock("prod-1", 10.5)).rejects.toThrow(
        "Quantity must be a non-negative integer",
      );
    });

    it("rejects unknown product", async () => {
      products.findById.mockResolvedValue(null);

      await expect(service.setStock("missing", 10)).rejects.toThrow(
        NotFoundError,
      );
    });
  });
});
