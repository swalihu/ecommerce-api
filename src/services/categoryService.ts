import { z } from "zod";
import {
  categoryRepository,
  type CategoryRepository,
} from "../repositories/categoryRepository";
import {
  productRepository,
  type ProductRepository,
} from "../repositories/productRepository";
import { AlreadyExistsError, NotFoundError } from "../errors";

const categorySchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
});

export type CategoryCreateInput = z.infer<typeof categorySchema>;
export type CategoryUpdateInput = z.infer<typeof categorySchema>;

export interface CategoryListItem {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export class CategoryService {
  constructor(
    private readonly categories: CategoryRepository = categoryRepository,
    private readonly products: ProductRepository = productRepository,
  ) {}

  async list(): Promise<CategoryListItem[]> {
    return this.categories.list();
  }

  async findById(id: string) {
    return this.categories.findById(id);
  }

  async create(data: CategoryCreateInput) {
    const parsed = categorySchema.parse(data);

    const existing = await this.categories.findByName(parsed.name);
    if (existing) {
      throw new AlreadyExistsError("Category", "name", parsed.name);
    }

    return this.categories.create({ name: parsed.name });
  }

  async update(id: string, data: CategoryUpdateInput) {
    const parsed = categorySchema.parse(data);

    const existing = await this.categories.findById(id);
    if (!existing) {
      throw new NotFoundError("Category", id);
    }

    if (parsed.name !== existing.name) {
      const conflict = await this.categories.findByName(parsed.name);
      if (conflict) {
        throw new AlreadyExistsError("Category", "name", parsed.name);
      }
    }

    return this.categories.update(id, { name: parsed.name });
  }

  async delete(id: string) {
    const existing = await this.categories.findById(id);
    if (!existing) {
      throw new NotFoundError("Category", id);
    }

    // A category with associated products cannot be deleted (protects
    // referential integrity; see FR-CAT-10).
    const products = await this.products.list({
      categoryId: id,
      page: 1,
      pageSize: 1,
    });
    if (products.total > 0) {
      throw new Error(
        `Cannot delete category "${existing.name}" because it has associated products`,
      );
    }

    return this.categories.delete(id);
  }
}

export const categoryService = new CategoryService();
