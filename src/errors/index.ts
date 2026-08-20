/**
 * Domain-level errors used by the persistence layer.
 *
 * Repositories throw these so callers (services) can map them to HTTP
 * responses without the persistence layer knowing about HTTP.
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

export class NotFoundError extends AppError {
  constructor(resource: string, identifier?: string | number) {
    super(`${resource} not found${identifier !== undefined ? ` (id: ${identifier})` : ''}`, 404);
  }
}

export class AlreadyExistsError extends AppError {
  constructor(resource: string, field: string, value: string) {
    super(`${resource} already exists with ${field} = "${value}"`, 409);
  }
}
