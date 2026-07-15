import { Request, Response } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/auth";
import { authorize } from "../middleware/authorization";
import { asyncHandler } from "../middleware/errorHandler";
import { NotFoundError } from "../errors";
import { categoryService } from "../services/categoryService";

const uuidParam = z.object({
  id: z.string().uuid("Invalid category ID"),
});

const categorySchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
});

const categoryListQuery = z.object({});

type CategoryCreateBody = z.infer<typeof categorySchema>;
type CategoryUpdateBody = z.infer<typeof categorySchema>;
type CategoryIdParams = z.infer<typeof uuidParam>;

export const idParamsValidation = validate(uuidParam, "params");
export const createValidation = validate(categorySchema, "body");
export const updateValidation = validate(categorySchema, "body");

export const requireAdmin = [authenticate, authorize("admin")];

export const listCategories = asyncHandler(
  async (_req: Request, res: Response) => {
    const categories = await categoryService.list();
    res.json({
      status: "success",
      statusCode: 200,
      data: categories,
    });
  },
);

export const getCategory = asyncHandler(
  async (req: Request, res: Response) => {
    const params = (req.validated?.params as CategoryIdParams) ?? {};
    const category = await categoryService.findById(params.id);
    if (!category) {
      throw new NotFoundError("Category", params.id);
    }
    res.json({
      status: "success",
      statusCode: 200,
      data: category,
    });
  },
);

export const createCategory = asyncHandler(
  async (req: Request, res: Response) => {
    const body = (req.validated?.body as CategoryCreateBody) ?? {};
    const category = await categoryService.create(body);
    res.status(201).json({
      status: "success",
      statusCode: 201,
      data: category,
    });
  },
);

export const updateCategory = asyncHandler(
  async (req: Request, res: Response) => {
    const params = (req.validated?.params as CategoryIdParams) ?? {};
    const body = (req.validated?.body as CategoryUpdateBody) ?? {};
    const category = await categoryService.update(params.id, body);
    res.json({
      status: "success",
      statusCode: 200,
      data: category,
    });
  },
);

export const deleteCategory = asyncHandler(
  async (req: Request, res: Response) => {
    const params = (req.validated?.params as CategoryIdParams) ?? {};
    await categoryService.delete(params.id);
    res.status(204).end();
  },
);
