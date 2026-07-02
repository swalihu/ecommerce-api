# Database Migration Testing

Migrations are managed with Prisma and applied in directory order
(`prisma/migrations/0001_init`, `prisma/migrations/0002_...`, …).

## Running migration tests against an isolated test database

Never target production data. Use a throwaway PostgreSQL database.

1. Provision an isolated PostgreSQL database for testing (never production).
2. Create a `.env` (gitignored) with `DATABASE_URL` pointing at the test DB.
   Never commit real credentials.
3. Apply migrations in order: `npm run prisma:migrate:dev`.
4. Run the test suite: `npm test`.
5. To verify integrity constraints, attempt to insert invalid data
   (e.g. a negative product price, stock quantity < 1, duplicate email or SKU)
   and confirm the database rejects it.
6. Drop/reset the test database when finished.

## Structural tests

`tests/migrations/migration.test.ts` verifies the migration files themselves
(existence, ordering, DDL contents, reverse/down documentation, and absence of
secrets) without requiring a live database.
