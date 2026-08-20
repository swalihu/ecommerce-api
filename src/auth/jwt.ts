import type { SignOptions, VerifyOptions } from 'jsonwebtoken';
import jwt from 'jsonwebtoken';
import { loadEnv, type EnvConfig } from '../config/env';
import { logger } from '../config/logger';

/** Claims carried in every access token. */
export interface TokenClaims {
  sub: string; // user id
  role: string; // "customer" | "admin"
}

export interface TokenPair {
  accessToken: string;
  expiresIn: number; // seconds
}

/**
 * JWT token service.
 *
 * Secrets come from validated configuration (never hardcoded). Tokens are
 * stateless access tokens with a configured expiry; there are no refresh
 * tokens in MVP.
 */
export class JwtService {
  private get env(): EnvConfig {
    return loadEnv();
  }

  get secret(): string {
    return this.env.JWT_SECRET;
  }

  get expiresIn(): string {
    return this.env.JWT_EXPIRES_IN;
  }

  /**
   * Sign an access token for a user.
   */
  sign(claims: TokenClaims): string {
    const options: SignOptions = {
      expiresIn: this.expiresIn as SignOptions['expiresIn'],
      issuer: 'ecommerce-api',
      audience: 'ecommerce-api',
    };
    return jwt.sign(claims, this.secret, options);
  }

  /**
   * Verify an access token and return its claims.
   *
   * Rejects expired, malformed, and invalid signatures. Logs verification
   * failures (without the token) for observability.
   */
  verify(token: string): TokenClaims {
    let payload: jwt.JwtPayload & TokenClaims;
    try {
      const options: VerifyOptions = {
        issuer: 'ecommerce-api',
        audience: 'ecommerce-api',
      };
      payload = jwt.verify(token, this.secret, options) as jwt.JwtPayload & TokenClaims;
    } catch (error) {
      logger.warn({ error: (error as Error).message }, 'token verification failed');
      throw new Error('Invalid or expired token');
    }
    return { sub: payload.sub, role: payload.role };
  }

  /** Decode a token without verification (for debugging only). */
  decodeUnverified(token: string): TokenClaims | null {
    const payload = jwt.decode(token) as jwt.JwtPayload | null;
    if (!payload || typeof payload === 'string') {
      return null;
    }
    return { sub: payload.sub ?? '', role: payload.role ?? '' };
  }
}

export const jwtService = new JwtService();
