import { Request, Response, NextFunction } from "express";
import { jwtService } from "../auth/jwt";
import { AppError } from "../errors";

export interface AuthenticatedRequest extends Request {
  user?: { id: string; role: string };
}

/**
 * JWT authentication middleware.
 *
 * Verifies a bearer access token and attaches the authenticated principal
 * (`{ id, role }`) to `req.user`. Missing, malformed, invalid, and expired
 * tokens are rejected with a 401 before reaching the route handler.
 * Public routes (health, auth) do not apply this middleware.
 */
export function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(new AppError("Missing or invalid token", 401));
  }

  const token = header.slice("Bearer ".length);
  try {
    const claims = jwtService.verify(token);
    req.user = { id: claims.sub, role: claims.role };
    next();
  } catch {
    return next(new AppError("Invalid or expired token", 401));
  }
}

export default authenticate;
