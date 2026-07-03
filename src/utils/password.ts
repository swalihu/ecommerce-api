import * as bcrypt from "bcrypt";

/** Cost factor for bcrypt. 12 is a safe, supported default (≈250ms on modern hardware). */
export const SALT_ROUNDS = 12;

/**
 * Hash a plaintext password for storage.
 *
 * Plaintext passwords are never persisted or logged; only the bcrypt hash is
 * returned for storage in the `password_hash` column.
 */
export async function hashPassword(plaintext: string): Promise<string> {
  if (typeof plaintext !== "string" || plaintext.length === 0) {
    throw new Error("password must be a non-empty string");
  }
  return bcrypt.hash(plaintext, SALT_ROUNDS);
}

/**
 * Verify a plaintext password against a stored bcrypt hash.
 *
 * Returns `false` (never throws) for mismatched or malformed hashes so callers
 * can treat invalid credentials uniformly without exposing hash internals.
 */
export async function verifyPassword(
  plaintext: string,
  hash: string,
): Promise<boolean> {
  if (typeof plaintext !== "string" || plaintext.length === 0) {
    return false;
  }
  if (typeof hash !== "string" || hash.length === 0) {
    return false;
  }
  try {
    return await bcrypt.compare(plaintext, hash);
  } catch {
    return false;
  }
}
