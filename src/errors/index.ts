/**
 * Domain-level errors used by the persistence layer.
 *
 * Repositories throw these so callers (services) can map them to HTTP
 * responses without the persistence layer knowing about HTTP.
 */

export class NotFoundError extends Error {
  constructor(resource: string, identifier?: string | number) {
    super(`${resource} not found${identifier !== undefined ? ` (id: ${identifier})` : ""}`);
    this.name = "NotFoundError";
  }
}

export class AlreadyExistsError extends Error {
  constructor(resource: string, field: string, value: string) {
    super(`${resource} already exists with ${field} = "${value}"`);
    this.name = "AlreadyExistsError";
  }
}
