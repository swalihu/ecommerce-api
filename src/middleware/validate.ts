import type { NextFunction, Request, Response } from 'express';
import type { ZodIssue, ZodSchema } from 'zod';

declare module 'express-serve-static-core' {
  interface Request {
    validated?: {
      body?: unknown;
      query?: unknown;
      params?: unknown;
    };
  }
}

export interface ValidationErrorItem {
  field: string;
  message: string;
}

export interface ValidationErrorBody {
  status: 'error';
  statusCode: number;
  message: string;
  errors: ValidationErrorItem[];
}

/**
 * Middleware that validates a request target (body, query, or params) against
 * a zod schema. On success, the parsed data is attached to `req.validated[target]`
 * and the handler is called. On failure, a 400 response is returned with
 * field-level error details; no internal implementation details are exposed.
 */
export function validate(schema: ZodSchema, target: 'body' | 'query' | 'params' = 'body') {
  return (_req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse((_req as unknown as Record<string, unknown>)[target]);

    if (!result.success) {
      const errors: ValidationErrorItem[] = result.error.issues.map((issue: ZodIssue) => ({
        field: issue.path.length ? issue.path.join('.') : '',
        message: issue.message,
      }));
      const body: ValidationErrorBody = {
        status: 'error',
        statusCode: 400,
        message: 'Validation failed',
        errors,
      };
      return res.status(400).json(body);
    }

    if (!_req.validated) {
      _req.validated = {};
    }
    (_req.validated as Record<string, unknown>)[target] = result.data;
    next();
  };
}
