import type { Response, NextFunction } from 'express';
import type { AuthenticatedRequest } from './auth';
import { AppError } from '../errors';

/**
 * Role-based authorization middleware.
 *
 * Requires an authenticated principal (set by `authenticate`). Grants access
 * only when the principal's role is one of the allowed roles; otherwise
 * returns 403. Enforced server-side, independent of route/UI structure.
 */
export function authorize(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('Insufficient permissions', 403));
    }
    next();
  };
}

export default authorize;
