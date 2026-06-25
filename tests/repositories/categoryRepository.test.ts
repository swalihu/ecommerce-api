import { PrismaClient, Prisma } from "@prisma/client";
import { CategoryRepository } from "../../src/repositories/categoryRepository";
import { AlreadyExistsError, NotFoundError } from "../../src/errors";

const makeCategory = (overrides: Partial<{
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  products: Array<{ id: string }>;
}> = {}) => ({
  id: "cat-1",
  name: "Electronics",
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
  products: [],
  ...overrides,
});

const mockCategory = {
  findMany: jest.fn(),
  create: jest.fn(),
  findUnique: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

const mockPrisma = { category: mockCategory } as unknown as PrismaClient;

describe("CategoryRepository", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("list", () => {
    it("returns categories ordered by name", async () => {
      const repo = new CategoryRepository(mockPrisma);
      const cats = [makeCategory({ name: "Books" }), makeCategory({ name: "Electronics" })];
      mockCategory.findMany.mockResolvedValue(cats);

      const result = await repo.list();

      expect(mockCategory.findMany).toHaveBeenCalledWith({
        orderBy: { name: "asc" },
      });
      expect(result).toEqual(cats);
    });
  });

  describe("create", () => {
    it("creates and returns a category", async () => {
      const repo = new CategoryRepository(mockPrisma);
      const created = makeCategory({ name: "Books" });
      mockCategory.create.mockResolvedValue(created);

      const result = await repo.create({ name: "Books" });

      expect(mockCategory.create).toHaveBeenCalledWith({
        data: { id: expect.any(String), name: "Books" },
      });
      expect(result).toEqual(created);
    });

    it("throws AlreadyExistsError when name is taken (P2002)", async () => {
      const repo = new CategoryRepository(mockPrisma);
      const p2002 = new Error("Unique constraint") as Prisma.PrismaClientKnownRequestError;
      p2002.code = "P2002";
      mockCategory.create.mockRejectedValue(p2002);

      await expect(repo.create({ name: "Electronics" })).rejects.toThrow(
        AlreadyExistsError,
      );
    });
  });

  describe("findById", () => {
    it("returns the category when found", async () => {
      const repo = new CategoryRepository(mockPrisma);
      const cat = makeCategory();
      mockCategory.findUnique.mockResolvedValue(cat);

      const result = await repo.findById("cat-1");

      expect(mockCategory.findUnique).toHaveBeenCalledWith({ where: { id: "cat-1" } });
      expect(result).toEqual(cat);
    });

    it("returns null when not found", async () => {
      const repo = new CategoryRepository(mockPrisma);
      mockCategory.findUnique.mockResolvedValue(null);

      const result = await repo.findById("missing");

      expect(result).toBeNull();
    });
  });

  describe("findByName", () => {
    it("returns the category when found", async () => {
      const repo = new CategoryRepository(mockPrisma);
      const cat = makeCategory();
      mockCategory.findUnique.mockResolvedValue(cat);

      const result = await repo.findByName("Electronics");

      expect(mockCategory.findUnique).toHaveBeenCalledWith({ where: { name: "Electronics" } });
      expect(result).toEqual(cat);
    });
  });

  describe("update", () => {
    it("updates and returns the category when it exists", async () => {
      const repo = new CategoryRepository(mockPrisma);
      const existing = makeCategory();
      const updated = makeCategory({ name: "Gadgets" });
      mockCategory.findUnique.mockResolvedValue(existing);
      mockCategory.update.mockResolvedValue(updated);

      const result = await repo.update("cat-1", { name: "Gadgets" });

      expect(mockCategory.update).toHaveBeenCalledWith({
        where: { id: "cat-1" },
        data: { name: "Gadgets" },
      });
      expect(result).toEqual(updated);
    });

    it("throws NotFoundError when it does not exist", async () => {
      const repo = new CategoryRepository(mockPrisma);
      mockCategory.findUnique.mockResolvedValue(null);

      await expect(repo.update("missing", { name: "X" })).rejects.toThrow(
        NotFoundError,
      );
      expect(mockCategory.update).not.toHaveBeenCalled();
    });

    it("throws AlreadyExistsError when the new name is taken (P2002)", async () => {
      const repo = new CategoryRepository(mockPrisma);
      mockCategory.findUnique.mockResolvedValue(makeCategory());
      const p2002 = new Error("Unique constraint") as Prisma.PrismaClientKnownRequestError;
      p2002.code = "P2002";
      mockCategory.update.mockRejectedValue(p2002);

      await expect(repo.update("cat-1", { name: "Electronics" })).rejects.toThrow(
        AlreadyExistsError,
      );
    });
  });

  describe("delete", () => {
    it("deletes the category when it has no products", async () => {
      const repo = new CategoryRepository(mockPrisma);
      const cat = makeCategory({ products: [] });
      mockCategory.findUnique.mockResolvedValue(cat);
      mockCategory.delete.mockResolvedValue(cat);

      const result = await repo.delete("cat-1");

      expect(mockCategory.delete).toHaveBeenCalledWith({ where: { id: "cat-1" } });
      expect(result).toEqual(cat);
    });

    it("throws when the category has associated products", async () => {
      const repo = new CategoryRepository(mockPrisma);
      mockCategory.findUnique.mockResolvedValue(makeCategory({ products: [{ id: "p1" }] }));

      await expect(repo.delete("cat-1")).rejects.toThrow(/associated products/);
      expect(mockCategory.delete).not.toHaveBeenCalled();
    });

    it("throws NotFoundError when it does not exist", async () => {
      const repo = new CategoryRepository(mockPrisma);
      mockCategory.findUnique.mockResolvedValue(null);

      await expect(repo.delete("missing")).rejects.toThrow(NotFoundError);
    });
  });
});
