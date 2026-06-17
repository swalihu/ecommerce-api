import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Centralized, singleton Prisma client.
 *
 * In development the client is attached to `globalThis` so hot-reloads do not
 * accumulate open connections. The database URL is read from the validated
 * `DATABASE_URL` environment variable (see `src/config/env.ts`).
 */
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
