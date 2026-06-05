# ADR 0003: Layered architecture

## Status

Accepted

## Context

As the API grows beyond a single health-check endpoint, request handling, business logic, and data access need clear separation so the codebase remains maintainable and testable.

## Decision

Each request flows through three layers:

1. Controller (route handler): parses the request, validates input, calls the service, returns the HTTP response. Knows nothing about the database.
2. Service: contains business rules and use-case logic; coordinates one or more repositories; enforces authorization and transactions (e.g. order placement + stock deduction).
3. Repository: thin data-access wrapper around the Prisma client; performs CRUD and queries; contains no business logic.

Directory layout:
- `src/controllers/` — HTTP handlers
- `src/services/` — business logic
- `src/repositories/` — data access
- `src/middleware/` — error handling, validation, authentication, authorization
- `src/routes/` — route definitions
- `src/config/` — env config, logger

## Alternatives considered

| Option | Reason not selected |
|--------|---------------------|
| Fat controllers (logic in route handlers) | Hard to test and reuse; mixes HTTP concerns with business rules. |
| Domain-driven design (aggregates, domain events) | Over-engineering for the current MVP scope; can be adopted later if complexity grows. |
| Direct Prisma calls in controllers | Bypasses business rules and transactions; harder to test and secure. |

## Rationale

The controller → service → repository separation keeps HTTP concerns out of business logic, makes services independently testable, and centralizes data access so transactions and validation live in one place.

## Consequences

- More files and indirection than a single-file approach; justified by maintainability.
- All data access must go through repositories; controllers must not import the Prisma client directly.
- Service methods that mutate multiple tables (order placement) must run in a transaction.
