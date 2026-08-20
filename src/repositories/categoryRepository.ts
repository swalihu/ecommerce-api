import type { PrismaClient, Category } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AlreadyExistsError, NotFoundError } from '../errors';
import { isUniqueConstraint } from './helpers';

export class CategoryRepository {
  constructor(private readonly client: PrismaClient = prisma) {}

  async list(): Promise<Category[]> {
    return this.client.category.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async create(data: { name: string }): Promise<Category> {
    const id = crypto.randomUUID();
    try {
      return await this.client.category.create({
        data: { id, name: data.name },
      });
    } catch (error) {
      if (isUniqueConstraint(error)) {
        throw new AlreadyExistsError('Category', 'name', data.name);
      }
      throw error;
    }
  }

  async findById(id: string): Promise<Category | null> {
    return this.client.category.findUnique({ where: { id } });
  }

  async findByName(name: string): Promise<Category | null> {
    return this.client.category.findUnique({ where: { name } });
  }

  async update(id: string, data: { name: string }): Promise<Category> {
    const existing = await this.client.category.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Category', id);
    }
    try {
      return await this.client.category.update({
        where: { id },
        data: { name: data.name },
      });
    } catch (error) {
      if (isUniqueConstraint(error)) {
        throw new AlreadyExistsError('Category', 'name', data.name);
      }
      throw error;
    }
  }

  async delete(id: string): Promise<Category> {
    const existing = await this.client.category.findUnique({
      where: { id },
      include: { products: { take: 1 } },
    });
    if (!existing) {
      throw new NotFoundError('Category', id);
    }
    if (existing.products.length > 0) {
      throw new Error(
        `Cannot delete category "${existing.name}" because it has associated products`
      );
    }
    return this.client.category.delete({ where: { id } });
  }
}

export const categoryRepository = new CategoryRepository();
