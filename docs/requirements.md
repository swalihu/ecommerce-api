# Product Requirements and User Stories

## Product purpose

A backend-only REST API for an online store. It lets customers browse products, manage a shopping cart, and place orders; it lets administrators manage products, categories, and inventory. There is no frontend — consumers are web/mobile clients and third-party integrations.

## Actors

| Actor | Description |
|-------|-------------|
| Customer | Registered user who can browse the catalog, maintain a cart, place orders, and view their own order history. |
| Admin | Staff user who can create, update, and delete products and categories, and manage inventory stock levels. |
| Unauthenticated visitor | Can browse public product listings and register/login. |

## MVP capabilities

1. User registration and login (JWT access token).
2. Product catalog: list products, view a single product, filter by category.
3. Categories: list, create, read, update, delete (admin).
4. Products: create, read, update, delete (admin); read (customer/unauthenticated).
5. Inventory tracking per product (stock quantity); orders cannot exceed available stock.
6. Shopping cart: add, update quantity, remove, list items (customer).
7. Order placement: convert cart to order, deduct stock, record order total (customer).
8. Order history and order detail (customer); all orders list and status update (admin).
9. Order status lifecycle: pending → paid → shipped → cancelled (admin transitions status; customer can cancel their own pending order).

## Functional requirements

### Authentication
- FR-AUTH-01: A customer can register with email and password; the password is hashed before storage.
- FR-AUTH-02: A registered customer can log in and receive a JWT access token.
- FR-AUTH-03: JWT tokens expire after a configured interval (default 7 days).
- FR-AUTH-04: Duplicate email registration is rejected.

### Catalog
- FR-CAT-01: Unauthenticated visitors and customers can list products with optional category filter and pagination.
- FR-CAT-02: Any actor can view a single product by ID.
- FR-CAT-03: Admins can create, update, and delete products.
- FR-CAT-04: A product has name, description, price, SKU, category, and stock quantity.
- FR-CAT-05: SKU is unique across products.
- FR-CAT-06: Price and stock quantity must be non-negative.

### Categories
- FR-CAT-07: Any actor can list categories.
- FR-CAT-08: Admins can create, update, and delete categories.
- FR-CAT-09: Category names are unique.
- FR-CAT-10: A category with associated products cannot be deleted (protect referential integrity).

### Cart
- FR-CART-01: A customer can add a product to their cart with a quantity.
- FR-CART-02: A customer can update the quantity of a cart item.
- FR-CART-03: A customer can remove a cart item.
- FR-CART-04: A customer can list their cart items with product details and line totals.
- FR-CART-05: Cart quantity cannot exceed available stock at add/update time.

### Orders
- FR-ORDER-01: A customer can place an order from their cart; stock is deducted atomically.
- FR-ORDER-02: An order records items, unit prices, quantities, and total.
- FR-ORDER-03: A customer can view their own orders and a single order's details.
- FR-ORDER-04: Admins can list all orders and update an order's status.
- FR-ORDER-05: Order status follows the lifecycle pending → paid → shipped → cancelled.
- FR-ORDER-06: A customer may cancel their own order only while it is pending.
- FR-ORDER-07: Placing an order with insufficient stock is rejected.

### Authorization
- FR-AUTHZ-01: Product/category mutation and order status mutation require the admin role.
- FR-AUTHZ-02: Cart and order operations require authentication and are scoped to the owning customer.
- FR-AUTHZ-03: Authorization is enforced in server-side code, not only in route structure.

## Non-functional requirements

- NFR-PERF-01: 95% of API requests respond in under 1 second (up to a few thousand records in year one).
- NFR-AVAIL-01: Target 99% monthly uptime.
- NFR-SEC-01: Passwords are hashed with bcrypt; no plaintext passwords stored.
- NFR-SEC-02: JWT secrets are never committed; provided via environment variable.
- NFR-DATA-01: Personal details (names, emails, phone numbers) are treated as sensitive data.
- NFR-DATA-02: Times are stored in UTC.
- NFR-INT-01: English language; one currency; no localization in MVP.

## Out of scope (explicitly excluded)

- Payment processing / payment gateway integration.
- Multi-currency support.
- Reporting and analytics.
- Data import from an existing system.
- Multi-tenant or organization support.
- Email/SMS notification delivery (beyond auth tokens).

## Acceptance criteria (testable)

- AC-01: Registering with a new email returns 201 and stores a hashed password; logging in with the same credentials returns a JWT.
- AC-02: Registering with an existing email returns 409.
- AC-03: Creating a product as admin returns 201; as customer returns 403; unauthenticated returns 401.
- AC-04: Listing products returns paginated results; filtering by category returns only matching products.
- AC-05: Placing an order deducts stock atomically; concurrent orders for the last unit do not oversell.
- AC-06: Updating order status to an invalid transition (e.g. cancelled → paid) is rejected.
- AC-07: A customer cannot view or modify another customer's cart or orders (returns 403/404).
- AC-08: Required request fields missing return 400 with validation error details.

## Open questions

- Exact JWT issuer/audience and rotation policy (to be confirmed before auth implementation).
- Password complexity requirements (to be confirmed).
- Hosting/deployment target (to be confirmed before containerization tasks).
- Whether admin users are seeded via CLI or registration + role promotion.
