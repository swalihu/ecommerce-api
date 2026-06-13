import { Request, Response, NextFunction } from "express";
import { logger } from "../config/logger";

/**
 * Operational error carried through the middleware stack with an HTTP status
 * code. Use this for expected failures (validation, not found, conflict) so
 * the error handler can map them to a documented status code.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Wraps an async route handler so rejected promises are forwarded to Express
 * error middleware instead of crashing the process.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/** Middleware: produce a 404 for any request that matches no route. */
export function notFound(_req: Request, _res: Response, next: NextFunction) {
  next(new AppError("Not found", 404));
}

/**
 * Centralized error handler.
 *
 * - `AppError` instances map to their status code and message.
 * * Unexpected errors become a generic 500; their stack trace is only
 *   included outside of production so internals are never leaked.
 */
export function errorHandler(
  err: Error | AppError,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
) {
  let statusCode = 500;
  let message = "Internal server error";

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else {
    logger.error({ err }, "unexpected error");
    if (process.env.NODE_ENV !== "production") {
      message = err.message;
    }
  }

  const body: Record<string, unknown> = {
    status: "error",
    statusCode,
    message,
  };
  if (process.env.NODE_ENV !== "production") {
    body.stack = err.stack;
  }

  res.status(statusCode).json(body);
}
