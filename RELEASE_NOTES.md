# Ecommerce API - v1.0.0 Release Notes

## Overview

Ecommerce API is a backend-only REST API for an online store. It provides user
registration and login (JWT), a product catalog with categories and inventory, a
shopping cart, and order placement with order history and status tracking.

Payments, reporting, localization, and multi-currency support are intentionally
out of scope for this release.

## Features

### Authentication
- User registration with email and password (passwords hashed with bcrypt)
- User login with JWT access token issuance
- JWT access tokens with configurable expiry
- Role-based access control (customer / admin)

### Product Catalog
- List products with optional category filtering and pagination
- View individual product details
- Admin-only: create, update, and delete products
- Unique SKU enforcement
- Inventory tracking per product

### Categories
- List categories
- View individual category details
- Admin-only: create, update, and delete categories
- Categories with associated products cannot be deleted

### Shopping Cart
- Add products to cart (customer-owned)
- Update cart item quantities
- Remove cart items
- View cart with product details and line totals
- Stock availability checked at add/update time

### Orders
- Place orders from cart (atomic stock deduction and order creation)
- View order history (customer: own orders; admin: all orders)
- View individual order details
- Admin-only: update order status (pending → paid/shipped/cancelled)
- Order status transitions are validated server-side

## API Documentation

The full API contract is documented in `docs/openapi.yaml` (OpenAPI 3.0.3).

## Testing

- 179 automated tests across 25 test suites
- Unit tests for all services (products, categories, cart, orders, auth)
- Integration tests for all API endpoints
- Migration tests verifying schema integrity
- TypeScript strict type-checking
- ESLint + Prettier linting with zero errors

## Known Limitations

- No payment processing (orders are recorded but not paid through a gateway)
- No multi-currency support (single currency only)
- No reporting or analytics
- No email/SMS notification delivery
- No password reset or email verification
- Rate limiters use in-memory storage (single-node only; use Redis for multi-node)
- No data import from existing systems

## Deployment

The application is containerized with Docker. A `Dockerfile` provides a
multi-stage build running as a non-root user. A `docker-compose.yml` provides
local development with PostgreSQL.

See `README.md` for setup instructions.

## Upgrade Notes

This is the initial release. No upgrade path is required.
