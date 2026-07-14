import { z } from "zod";
import {
  productRepository,
  type ProductRepository,
} from "../repositories/productRepository";
import {
  categoryRepository,
  type CategoryRepository,
} from "../repositories/categoryRepository";
import {
  AlreadyExistsError,
  NotFoundError,
} from "../errors";

export interface ProductFilter {
  categoryId?: string;
}

export interface ProductListResult {
  data: Array<{
    id: string;
    name: string;
    description: string | null;
    price: number;
    sku: string;
    stockQuantity: number;
    categoryId: string;
    createdAt: Date;
    updatedAt: Date;
  }>;
  total: number;
  page: number;
  pageSize: number;
}

export type ProductCreateInput = {
  name: string;
  description?: string | null;
  price: number;
  sku: string;
  stockQuantity: number;
  categoryId: string;
};

export type ProductUpdateInput = {
  name?: string;
  description?: string | null;
  price?: number;
  sku?: string;
  stockQuantity?: number;
  categoryId?: string;
};

const createSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  description: z.string().nullable().optional(),
  price: z.number().nonnegative("Price must be non-negative"),
  sku: z.string().min(1, "SKU is required"),
  stockQuantity: z.number().int().nonnegative("Stock quantity must be non-negative"),
  categoryId: z.string().min(1, "Category is required"),
});

const updateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().nullable().optional(),
  price: z.number().nonnegative().optional(),
  sku: z.string().min(1).optional(),
  stockQuantity: z.number().int().nonnegative().optional(),
  categoryId: z.string().min(1).optional(),
});

export class ProductService {
  constructor(
    private readonly products: ProductRepository = productRepository,
    private readonly categories: CategoryRepository = categoryRepository,
  ) {}

  async create(input: ProductCreateInput) {
    const parsed = createSchema.parse(input);

    const existing = await this.products.findBySku(parsed.sku);
    if (existing) {
      throw new AlreadyExistsError("Product", "sku", parsed.sku);
    }

    const category = await this.categories.findById(parsed.categoryId);
    if (!category) {
      throw new NotFoundError("Category", parsed.categoryId);
    }

    return this.products.create({
      name: parsed.name,
      description: parsed.description === null ? undefined : parsed.description,
      price: parsed.price,
      sku: parsed.sku,
      stockQuantity: parsed.stockQuantity,
      categoryId: parsed.categoryId,
    });
  }

  async findById(id: string) {
    return this.products.findById(id);
  }

  async list(
    filter: ProductFilter & { page?: number; pageSize?: number },
  ): Promise<ProductListResult> {
    const result = await this.products.list(filter);
    return {
      data: result.data.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        price: Number(p.price),
        sku: p.sku,
        stockQuantity: p.stockQuantity,
        categoryId: p.categoryId,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      })),
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
    };
  }

  async update(id: string, input: ProductUpdateInput) {
    const parsed = updateSchema.parse(input);

    const existing = await this.products.findById(id);
    if (!existing) {
      throw new NotFoundError("Product", id);
    }

    if (parsed.sku !== undefined && parsed.sku !== existing.sku) {
      const conflict = await this.products.findBySku(parsed.sku);
      if (conflict) {
        throw new AlreadyExistsError("Product", "sku", parsed.sku);
      }
    }

    if (parsed.categoryId !== undefined) {
      const category = await this.categories.findById(parsed.categoryId);
      if (!category) {
        throw new NotFoundError("Category", parsed.categoryId);
      }
    }

    return this.products.update(id, parsed);
  }

  async delete(id: string) {
    const existing = await this.products.findById(id);
    if (!existing) {
      throw new NotFoundError("Product", id);
    }
    return this.products.delete(id);
  }
}

export const productService = new ProductService();
