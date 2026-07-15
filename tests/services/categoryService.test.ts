import { CategoryService } from "../../src/services/categoryService";
import { AlreadyExistsError, NotFoundError } from "../../src/errors";

const makeCategory = (overrides: Partial<{
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}> = {}) => ({
  id: "cat-1",
  name: "Electronics",
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
  ...overrides,
});

describe("CategoryService", () => {
  const categories = {
    list: jest.fn(),
    create: jest.fn(),
    findById: jest.fn(),
    findByName: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };
  const products = {
    list: jest.fn(),
  };

  const repo: any = { category: categories, product: products };
  const service = new CategoryService(repo.category, repo.product);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("list", () => {
    it("returns all categories", async () => {
      const cats = [makeCategory(), makeCategory({ id: "cat-2", name: "Books" })];
      categories.list.mockResolvedValue(cats);

      const result = await service.list();

      expect(result).toEqual(cats);
      expect(categories.list).toHaveBeenCalledTimes(1);
    });
  });

  describe("create", () => {
    it("creates a category when name is unique", async () => {
      categories.findByName.mockResolvedValue(null);
      categories.create.mockResolvedValue(makeCategory({ name: "Books" }));

      const result = await service.create({ name: "Books" });

      expect(categories.create).toHaveBeenCalledWith({ name: "Books" });
      expect(result.name).toBe("Books");
    });

    it("rejects empty name", async () => {
      await expect(service.create({ name: "" })).rejects.toThrow();
      expect(categories.create).not.toHaveBeenCalled();
    });

    it("rejects duplicate name", async () => {
      categories.findByName.mockResolvedValue(makeCategory());

      await expect(service.create({ name: "Electronics" })).rejects.toThrow(
        AlreadyExistsError,
      );
      expect(categories.create).not.toHaveBeenCalled();
    });
  });

  describe("findById", () => {
    it("returns the category when found", async () => {
      const cat = makeCategory();
      categories.findById.mockResolvedValue(cat);

      const result = await service.findById("cat-1");

      expect(categories.findById).toHaveBeenCalledWith("cat-1");
      expect(result).toEqual(cat);
    });

    it("returns null when not found", async () => {
      categories.findById.mockResolvedValue(null);

      const result = await service.findById("missing");

      expect(result).toBeNull();
    });
  });

  describe("update", () => {
    it("updates a category when it exists", async () => {
      const existing = makeCategory();
      const updated = makeCategory({ name: "Gadgets" });
      categories.findById.mockResolvedValue(existing);
      categories.findByName.mockResolvedValue(null);
      categories.update.mockResolvedValue(updated);

      const result = await service.update("cat-1", { name: "Gadgets" });

      expect(categories.update).toHaveBeenCalledWith("cat-1", {
        name: "Gadgets",
      });
      expect(result).toEqual(updated);
    });

    it("rejects unknown category", async () => {
      categories.findById.mockResolvedValue(null);

      await expect(service.update("missing", { name: "X" })).rejects.toThrow(
        NotFoundError,
      );
    });

    it("rejects duplicate name on update", async () => {
      categories.findById.mockResolvedValue(makeCategory());
      categories.findByName.mockResolvedValue(makeCategory({ name: "Books" }));

      await expect(
        service.update("cat-1", { name: "Books" }),
      ).rejects.toThrow(AlreadyExistsError);
    });
  });

  describe("delete", () => {
    it("deletes a category with no products", async () => {
      const cat = makeCategory();
      categories.findById.mockResolvedValue(cat);
      products.list.mockResolvedValue({ data: [], total: 0, page: 1, pageSize: 1 });
      categories.delete.mockResolvedValue(cat);

      const result = await service.delete("cat-1");

      expect(categories.delete).toHaveBeenCalledWith("cat-1");
      expect(result).toEqual(cat);
    });

    it("rejects unknown category", async () => {
      categories.findById.mockResolvedValue(null);

      await expect(service.delete("missing")).rejects.toThrow(NotFoundError);
    });

    it("rejects deletion when category has products", async () => {
      categories.findById.mockResolvedValue(makeCategory());
      products.list.mockResolvedValue({
        data: [{ id: "p1" }],
        total: 1,
        page: 1,
        pageSize: 1,
      });

      await expect(service.delete("cat-1")).rejects.toThrow(
        /associated products/,
      );
      expect(categories.delete).not.toHaveBeenCalled();
    });
  });
});
