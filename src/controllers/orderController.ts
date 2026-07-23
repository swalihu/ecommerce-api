import { Request, Response } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/auth";
import { OrderService } from "../services/orderService";
import { orderRepository } from "../repositories/orderRepository";
import { NotFoundError } from "../errors";

const uuidParam = z.object({
  id: z.string().uuid("Invalid order ID"),
});

const orderListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

type OrderIdParams = z.infer<typeof uuidParam>;
type OrderListQuery = z.infer<typeof orderListQuery>;

export const idParamsValidation = validate(uuidParam, "params");
export const listQueryValidation = validate(orderListQuery, "query");

const orderService = new OrderService(orderRepository);

export const listOrders = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const query = (req.validated?.query as OrderListQuery) ?? {};
    const result = await orderService.listOrders(userId, {
      page: query.page,
      pageSize: query.pageSize,
    });
    res.json({
      status: "success",
      statusCode: 200,
      data: result,
    });
  },
);

export const getOrder = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const role = req.user!.role;
    const params = (req.validated?.params as OrderIdParams) ?? {};
    const order = role === "admin"
      ? await orderService.getOrderAny(params.id)
      : await orderService.getOrder(params.id, userId);
    if (!order) {
      throw new NotFoundError("Order", params.id);
    }
    res.json({
      status: "success",
      statusCode: 200,
      data: order,
    });
  },
);
