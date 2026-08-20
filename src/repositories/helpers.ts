import type { Prisma } from '@prisma/client';

export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

/** Normalize and bound pagination params so callers cannot request unbounded pages. */
export function normalizePagination(params: PaginationParams) {
  const page = Math.max(1, Number(params.page ?? DEFAULT_PAGE));
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, Number(params.pageSize ?? DEFAULT_PAGE_SIZE))
  );
  return { page, pageSize, skip: (page - 1) * pageSize };
}

/** Detect Prisma unique-constraint violations (P2002). */
export function isUniqueConstraint(error: unknown): boolean {
  return (
    error instanceof Object && (error as Prisma.PrismaClientKnownRequestError).code === 'P2002'
  );
}
