import type { PrismaClient, CartItem, Product } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { NotFoundError } from '../errors';
import { isUniqueConstraint } from './helpers';

export class CartRepository {
  constructor(private readonly client: PrismaClient = prisma) {}

  private userProductWhere(userId: string, productId: string) {
    return { userId, productId };
  }

  async list(userId: string): Promise<(CartItem & { product: Product })[]> {
    return this.client.cartItem.findMany({
      where: { userId },
      include: { product: true },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async add(data: { userId: string; productId: string; quantity: number }): Promise<CartItem> {
    const existing = await this.client.cartItem.findFirst({
      where: this.userProductWhere(data.userId, data.productId),
    });
    const id = crypto.randomUUID();
    if (existing) {
      return this.client.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + data.quantity },
      });
    }
    try {
      return await this.client.cartItem.create({
        data: { id, userId: data.userId, productId: data.productId, quantity: data.quantity },
      });
    } catch (error) {
      if (isUniqueConstraint(error)) {
        // Race: another request added the line between our check and create.
        const latest = await this.client.cartItem.findFirst({
          where: this.userProductWhere(data.userId, data.productId),
        });
        if (!latest) {
          throw new Error('Cart item not found after conflict');
        }
        return this.client.cartItem.update({
          where: { id: latest.id },
          data: { quantity: latest.quantity + data.quantity },
        });
      }
      throw error;
    }
  }

  async updateQuantity(userId: string, productId: string, quantity: number): Promise<CartItem> {
    const existing = await this.client.cartItem.findFirst({
      where: this.userProductWhere(userId, productId),
    });
    if (!existing) {
      throw new NotFoundError('Cart item', `${userId}:${productId}`);
    }
    return this.client.cartItem.update({
      where: { id: existing.id },
      data: { quantity },
    });
  }

  async remove(userId: string, productId: string): Promise<CartItem> {
    const existing = await this.client.cartItem.findFirst({
      where: this.userProductWhere(userId, productId),
    });
    if (!existing) {
      throw new NotFoundError('Cart item', `${userId}:${productId}`);
    }
    return this.client.cartItem.delete({ where: { id: existing.id } });
  }
}

export const cartRepository = new CartRepository();
