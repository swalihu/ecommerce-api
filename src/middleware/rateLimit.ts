import rateLimit from "express-rate-limit";

/**
 * Rate limiters configured per risk profile.
 *
 * All limits are per IP address using an in-memory store (suitable for a
 * single-node deployment; use Redis store for multi-node).
 *
 * - `apiLimiter`: general limit applied to all routes.
 * - `authLimiter`: stricter limit applied to authentication endpoints
 *   (register/login) to mitigate brute-force and credential-stuffing attacks.
 */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window per IP
  standardHeaders: true, // send RateLimit-* headers
  legacyHeaders: false, // disable X-RateLimit-* headers
  message: {
    status: "error",
    statusCode: 429,
    message: "Too many requests, please try again later.",
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // 30 authentication attempts per window per IP (stricter than general)
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: "error",
    statusCode: 429,
    message: "Too many authentication attempts, please try again later.",
  },
});
