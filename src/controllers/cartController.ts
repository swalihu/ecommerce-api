import type { Response } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../middleware/errorHandler';
import { AppError } from '../errors';
import { cartService } from '../services/cartService';
import type { AuthenticatedRequest } from '../middleware/auth';

const uuidParam = z.object({
  productId: z.string().uuid('Invalid product ID'),
});

const cartItemSchema = z.object({
  productId: z.string().uuid('Invalid product ID'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
});

const quantitySchema = z.object({
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
});

type CartItemBody = z.infer<typeof cartItemSchema>;
type CartItemParams = z.infer<typeof uuidParam>;
type QuantityBody = z.infer<typeof quantitySchema>;

export const itemValidation = validate(cartItemSchema, 'body');
export const quantityValidation = validate(quantitySchema, 'body');
export const paramsValidation = validate(uuidParam, 'params');

export const getCart = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const userId = req.user.id;
  const cart = await cartService.list(userId);
  res.json({
    status: 'success',
    statusCode: 200,
    data: cart,
  });
});

export const addCartItem = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const userId = req.user.id;
  const body = (req.validated?.body as CartItemBody) ?? {};
  const result = await cartService.add({
    userId,
    productId: body.productId,
    quantity: body.quantity,
  });
  res.status(200).json({
    status: 'success',
    statusCode: 200,
    data: result,
  });
});

export const updateCartItem = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const userId = req.user.id;
  const params = (req.validated?.params as CartItemParams) ?? {};
  const body = (req.validated?.body as QuantityBody) ?? {};
  const result = await cartService.updateQuantity({
    userId,
    productId: params.productId,
    quantity: body.quantity,
  });
  res.json({
    status: 'success',
    statusCode: 200,
    data: result,
  });
});

export const removeCartItem = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const userId = req.user.id;
  const params = (req.validated?.params as CartItemParams) ?? {};
  const result = await cartService.remove({
    userId,
    productId: params.productId,
  });
  res.json({
    status: 'success',
    statusCode: 200,
    data: result,
  });
});
