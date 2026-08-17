# Ecommerce API

Backend-only REST API for an online store.

## Purpose

A minimal TypeScript/Express backend providing user registration and login (JWT), a product catalog with categories and inventory, a shopping cart, and order placement with history. Payments, reporting, localization, and multi-currency support are intentionally out of scope for the initial release.

## Current stack

- Language: TypeScript
- Runtime: Node.js
- Framework: Express
- Database: PostgreSQL (via Prisma ORM)
- Authentication: JWT (access tokens)
- Validation: zod
- Logging: pino
- Testing: Jest + Supertest
- Lint/format: ESLint + Prettier

## Prerequisites

- Node.js (LTS)
- npm
- PostgreSQL database instance (connection details via `DATABASE_URL`)

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template and fill in values:

   ```bash
   copy .env.example .env
   ```

   Required variables: `PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV`.

3. Set up the database schema:

   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

   The first command generates the Prisma client; the second creates and applies the initial migration.

4. Run the development server:

   ```bash
   npm run dev
   ```

   The API listens on `PORT` (default `3000`) and exposes `GET /health`.

## Available scripts

| Script | Purpose |
|--------|---------|
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run start` | Run the compiled app (`node dist/index.js`) |
| `npm run dev` | Run with `ts-node` for development |
| `npm run typecheck` | Type-check without emitting (`tsc --noEmit`) |
| `npm test` | Run the Jest test suite |
| `npm run prisma` | Run Prisma CLI |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run prisma:migrate:dev` | Create and apply migrations |
| `npm run prisma:migrate:deploy` | Apply migrations (production) |

## Environment

See `.env.example` for required variables:

| Variable | Description |
|----------|-------------|
| `PORT` | HTTP port (default: 3000) |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret for signing JWT access tokens |
| `JWT_EXPIRES_IN` | Token expiry (e.g. `7d`) |
| `NODE_ENV` | `development`, `production`, or `test` |

`.env` is intentionally not tracked.

## API documentation

The OpenAPI 3 specification is in `docs/openapi.yaml`.

## Project structure

```
src/
  app.ts           - Express app factory
  index.ts         - Server entry point
  config/          - Environment, logging, Prisma client
  controllers/     - HTTP route handlers
  middleware/      - Error handling, validation, auth, rate limiting
  repositories/    - Data access (Prisma wrappers)
  routes/          - Route definitions
  services/        - Business logic
tests/
  routes/          - API integration tests
  services/        - Service unit tests
  middleware/      - Middleware unit tests
  migrations/      - Migration structural tests
prisma/
  schema.prisma    - Prisma data model
  migrations/      - Database migrations
docs/
  openapi.yaml     - OpenAPI 3 API specification
  requirements.md  - Product requirements
  database-schema.md - Database design
  adr/             - Architecture decision records
```

## Project status

See `PROJECT-STATUS.md` for the current task board, recent commits, and blockers.

> `PROJECT-STATUS.md`, `tasks/`, `AGENT-INSTRUCTIONS.md`, and `.opencode/` are agent working records and are not part of the shipped project.