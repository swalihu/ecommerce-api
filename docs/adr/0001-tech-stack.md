# ADR 0001: Technology stack

## Status

Accepted

## Context

The ecommerce API is a new backend-only service. We need to choose a language, runtime, web framework, database, ORM, and authentication approach before writing implementation code. The team prefers a mature, well-documented stack with strong TypeScript support and a relational database suitable for inventory and order integrity.

## Decision

- Language/runtime: TypeScript on Node.js (LTS)
- Web framework: Express
- Database: PostgreSQL
- ORM/data access: Prisma
- Authentication: JWT access tokens (stateless)
- Password hashing: bcrypt
- Testing: Jest + Supertest
- API documentation: OpenAPI 3

## Alternatives considered

| Option | Reason not selected |
|--------|---------------------|
| JavaScript (no TypeScript) | No static type safety; increases risk of runtime type errors in request/response handling. |
| NestJS | More opinionated boilerplate than needed for the current MVP scope; Express is simpler and sufficient. |
| MongoDB / document store | Orders and inventory require strong consistency and referential integrity; a relational DB is a better fit. |
| TypeORM / Sequelize | Prisma offers a cleaner schema-first migration workflow and type-safe generated client. |
| Session-based auth | Requires server-side session store; JWT is simpler for a stateless API consumed by varied clients. |

## Rationale

TypeScript + Express provides a familiar, low-friction foundation. PostgreSQL + Prisma give strong consistency, transactions (needed for order placement / stock deduction), and a type-safe client. Stateless JWT access tokens avoid session storage and suit a backend-only API consumed by web/mobile clients.

## Consequences

- Developers must keep `prisma/schema.prisma` and migrations in sync.
- JWT secrets must be provided via environment variables and never committed.
- Token revocation is not supported in MVP; short expiry (7 days) limits exposure of stolen tokens.
- Express requires manual route/controller wiring; discipline is needed to maintain the layered architecture (ADR 0003).
