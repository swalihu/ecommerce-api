import { PrismaClient, Prisma, Product } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { AlreadyExistsError, NotFoundError } from "../errors";
import { isUniqueConstraint, normalizePagination } from "./helpers";

export interface ProductFilter {
  categoryId?: string;
}

export interface ProductListResult {
  data: Product[];
  total: number;
  page: number;
  pageSize: number;
}

export type ProductUpdateInput = {
  name?: string;
  description?: string | null;
  price?: number;
  sku?: string;
  stockQuantity?: number;
  categoryId?: string;
};

export class ProductRepository {
  constructor(private readonly client: PrismaClient = prisma) {}

  /**
   * Passthrough to Prisma's raw query API, used for atomic conditional updates
   * (for example, stock deduction that must not oversell).
   */
  async $queryRawUnsafe<T = any>(
    query: string,
    ...values: unknown[]
  ): Promise<T> {
    return this.client.$queryRawUnsafe(query, ...values);
  }

  async list(
    filter: ProductFilter & { page?: number; pageSize?: number },
  ): Promise<ProductListResult> {
    const { page, pageSize, skip } = normalizePagination(filter);
    const where: Prisma.ProductWhereInput = {};
    if (filter.categoryId) {
      where.categoryId = filter.categoryId;
    }

    const [data, total] = await this.client.$transaction([
      this.client.product.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: "desc" },
      }),
      this.client.product.count({ where }),
    ]);

    return { data, total, page, pageSize };
  }

  async create(data: {
    name: string;
    description?: string;
    price: number;
    sku: string;
    stockQuantity: number;
    categoryId: string;
  }): Promise<Product> {
    const id = crypto.randomUUID();
    try {
      return await this.client.product.create({
        data: {
          id,
          name: data.name,
          description: data.description,
          price: data.price,
          sku: data.sku,
          stockQuantity: data.stockQuantity,
          categoryId: data.categoryId,
        },
      });
    } catch (error) {
      if (isUniqueConstraint(error)) {
        throw new AlreadyExistsError("Product", "sku", data.sku);
      }
      throw error;
    }
  }

  async findById(id: string): Promise<Product | null> {
    return this.client.product.findUnique({ where: { id } });
  }

  async findBySku(sku: string): Promise<Product | null> {
    return this.client.product.findUnique({ where: { sku } });
  }

  async update(id: string, data: ProductUpdateInput): Promise<Product> {
    const existing = await this.client.product.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError("Product", id);
    }
    try {
      return await this.client.product.update({ where: { id }, data });
    } catch (error) {
      if (isUniqueConstraint(error) && data.sku) {
        throw new AlreadyExistsError("Product", "sku", data.sku);
      }
      throw error;
    }
  }

  async delete(id: string): Promise<Product> {
    const existing = await this.client.product.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError("Product", id);
    }
    return this.client.product.delete({ where: { id } });
  }
}

export const productRepository = new ProductRepository();
