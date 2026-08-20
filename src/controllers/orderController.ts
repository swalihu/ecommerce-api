import type { Response } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/authorization';
import { asyncHandler } from '../middleware/errorHandler';
import type { AuthenticatedRequest } from '../middleware/auth';
import { OrderService } from '../services/orderService';
import { orderRepository } from '../repositories/orderRepository';
import { NotFoundError, AppError } from '../errors';

const uuidParam = z.object({
  id: z.string().uuid('Invalid order ID'),
});

const orderListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

const orderStatusSchema = z.object({
  status: z.enum(['pending', 'paid', 'shipped', 'cancelled']),
});

type OrderIdParams = z.infer<typeof uuidParam>;
type OrderListQuery = z.infer<typeof orderListQuery>;
type OrderStatusBody = z.infer<typeof orderStatusSchema>;

export const idParamsValidation = validate(uuidParam, 'params');
export const listQueryValidation = validate(orderListQuery, 'query');
export const statusValidation = validate(orderStatusSchema, 'body');

export const requireAdmin = [authenticate, authorize('admin')];

const orderService = new OrderService(orderRepository);

export const listOrders = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const userId = req.user.id;
  const query = (req.validated?.query as OrderListQuery) ?? {};
  const result = await orderService.listOrders(userId, {
    page: query.page,
    pageSize: query.pageSize,
  });
  res.json({
    status: 'success',
    statusCode: 200,
    data: result,
  });
});

export const getOrder = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const userId = req.user.id;
  const role = req.user.role;
  const params = (req.validated?.params as OrderIdParams) ?? {};
  const order =
    role === 'admin'
      ? await orderService.getOrderAny(params.id)
      : await orderService.getOrder(params.id, userId);
  if (!order) {
    throw new NotFoundError('Order', params.id);
  }
  res.json({
    status: 'success',
    statusCode: 200,
    data: order,
  });
});

export const updateOrderStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const params = (req.validated?.params as OrderIdParams) ?? {};
  const body = (req.validated?.body as OrderStatusBody) ?? {};
  const order = await orderService.updateOrderStatus(params.id, body.status);
  if (!order) {
    throw new NotFoundError('Order', params.id);
  }
  res.json({
    status: 'success',
    statusCode: 200,
    data: order,
  });
});
