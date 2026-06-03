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
- Lint/format: ESLint + Prettier (to be configured)
- Testing: Jest + Supertest (to be configured)
- Containerization: Docker / Compose (to be configured)

> The above stack is the proposed baseline. Confirm specific versions (Node.js, TypeScript, Prisma, database provider, auth policy) before production work.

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

3. Run the development server:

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

## Environment

See `.env.example` for required variables (`PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV`). `.env` is intentionally not tracked.

## Status

Minimal project skeleton only. No product feature implementation has started yet. See `PROJECT-STATUS.md` and `tasks/` for the current plan.

> `PROJECT-STATUS.md`, `tasks/`, `AGENT-INSTRUCTIONS.md`, and `.opencode/` are agent working records and are not part of the shipped project.
