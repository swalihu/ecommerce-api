import { Request, Response, NextFunction } from "express";
import { AuthenticatedRequest } from "./auth";
import { AppError } from "../errors";

/**
 * Resource ownership middleware.
 *
 * Requires an authenticated principal (set by `authenticate`). Admins may
 * access any resource. Customers may access only resources they own, as
 * determined by `getOwnerId` (for example the `userId` on a cart or order).
 * Cross-user access is denied with 403. Enforced server-side.
 */
export function requireOwnership(
  getOwnerId: (req: AuthenticatedRequest) => string | undefined
) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }

    if (req.user.role === "admin") {
      return next();
    }

    const ownerId = getOwnerId(req);
    if (!ownerId || ownerId !== req.user.id) {
      return next(new AppError("Insufficient permissions", 403));
    }

    next();
  };
}

export default requireOwnership;
