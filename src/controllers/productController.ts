import { Request, Response } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/auth";
import { authorize } from "../middleware/authorization";
import { asyncHandler } from "../middleware/errorHandler";
import { NotFoundError } from "../errors";
import { productService } from "../services/productService";

const uuidParam = z.object({
  id: z.string().uuid("Invalid product ID"),
});

const productCreateSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  description: z.string().nullable().optional(),
  price: z.number().nonnegative("Price must be non-negative"),
  sku: z.string().min(1, "SKU is required"),
  stockQuantity: z.number().int().nonnegative("Stock quantity must be non-negative"),
  categoryId: z.string().uuid("Invalid category ID"),
});

const productUpdateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().nullable().optional(),
  price: z.number().nonnegative("Price must be non-negative").optional(),
  sku: z.string().min(1).optional(),
  stockQuantity: z.number().int().nonnegative("Stock quantity must be non-negative").optional(),
  categoryId: z.string().uuid("Invalid category ID").optional(),
});

const productListQuery = z.object({
  category: z.string().uuid("Invalid category ID").optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

type ProductCreateBody = z.infer<typeof productCreateSchema>;
type ProductUpdateBody = z.infer<typeof productUpdateSchema>;
type ProductListQuery = z.infer<typeof productListQuery>;
type ProductIdParams = z.infer<typeof uuidParam>;

export const listValidation = validate(productListQuery, "query");
export const idParamsValidation = validate(uuidParam, "params");
export const createValidation = validate(productCreateSchema, "body");
export const updateValidation = validate(productUpdateSchema, "body");

export const requireAdmin = [authenticate, authorize("admin")];

export const listProducts = asyncHandler(
  async (req: Request, res: Response) => {
    const query = (req.validated?.query as ProductListQuery) ?? {};
    const result = await productService.list({
      categoryId: query.category,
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

export const getProduct = asyncHandler(
  async (req: Request, res: Response) => {
    const params = (req.validated?.params as ProductIdParams) ?? {};
    const product = await productService.findById(params.id);
    if (!product) {
      throw new NotFoundError("Product", params.id);
    }
    res.json({
      status: "success",
      statusCode: 200,
      data: product,
    });
  },
);

export const createProduct = asyncHandler(
  async (req: Request, res: Response) => {
    const body = (req.validated?.body as ProductCreateBody) ?? {};
    const product = await productService.create(body);
    res.status(201).json({
      status: "success",
      statusCode: 201,
      data: product,
    });
  },
);

export const updateProduct = asyncHandler(
  async (req: Request, res: Response) => {
    const params = (req.validated?.params as ProductIdParams) ?? {};
    const body = (req.validated?.body as ProductUpdateBody) ?? {};
    const product = await productService.update(params.id, body);
    res.json({
      status: "success",
      statusCode: 200,
      data: product,
    });
  },
);

export const deleteProduct = asyncHandler(
  async (req: Request, res: Response) => {
    const params = (req.validated?.params as ProductIdParams) ?? {};
    await productService.delete(params.id);
    res.status(204).end();
  },
);
