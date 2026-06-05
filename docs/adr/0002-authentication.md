# ADR 0002: Authentication

## Status

Accepted

## Context

The API needs to authenticate customers (email/password) and distinguish admin users. We must decide how credentials are verified, how sessions are represented, and how tokens are issued and validated.

## Decision

- Customers register and log in with email + password.
- Passwords are hashed with bcrypt before storage; plaintext passwords are never stored.
- Successful login returns a stateless JWT access token (Bearer).
- The JWT is passed in the `Authorization: Bearer <token>` header on authenticated requests.
- Tokens expire after a configured interval (default 7 days).
- The token carries the user's ID and role (`customer` or `admin`).
- Authentication middleware verifies the token and populates the request context.
- Token revocation / refresh tokens are out of scope for MVP.

## Alternatives considered

| Option | Reason not selected |
|--------|---------------------|
| Session cookies + server-side store | Adds stateful infrastructure (Redis/database sessions) unnecessary for MVP; less suited to mobile/SPA clients. |
| OAuth2 / social login | Adds third-party dependency and complexity; email/password satisfies the MVP requirement. |
| API keys | Suitable for service-to-service calls, not end-user authentication. |
| Argon2 / scrypt instead of bcrypt | bcrypt is widely supported in Node.js and adequate; Argon2 adds native-module complexity. |

## Rationale

Email/password + bcrypt + JWT is the simplest approach that meets the stated authentication requirement while keeping the API stateless. Bcrypt is an appropriate password-hashing algorithm. JWT avoids session storage and works across client types.

## Consequences

- Stolen tokens remain valid until expiry; mitigate with short expiry and HTTPS in production.
- No password reset / email verification in MVP (out of scope).
- Role claims must be trusted from the token; authorization (ADR 0003 / FR-AUTHZ) is enforced server-side.
- `JWT_SECRET` must be configured via environment variable and never committed.
