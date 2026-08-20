import type { TokenClaims } from '../../src/auth/jwt';
import { JwtService } from '../../src/auth/jwt';
import { resetEnvForTesting } from '../../src/config/env';

describe('JWT token service', () => {
  const service = new JwtService();

  beforeEach(() => {
    resetEnvForTesting();
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/ecommerce_api';
    process.env.JWT_SECRET = 'test-secret-do-not-use-in-production';
    process.env.JWT_EXPIRES_IN = '1h';
    process.env.NODE_ENV = 'test';
  });

  it('signs and verifies a token with sub and role claims', () => {
    const claims: TokenClaims = { sub: 'user-123', role: 'customer' };
    const token = service.sign(claims);
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3);

    const verified = service.verify(token);
    expect(verified.sub).toBe('user-123');
    expect(verified.role).toBe('customer');
  });

  it('rejects a tampered token', () => {
    const token = service.sign({ sub: 'user-123', role: 'customer' });
    const tampered = token.slice(0, -5) + 'XXXXX';
    expect(() => service.verify(tampered)).toThrow('Invalid or expired token');
  });

  it('rejects a token signed with a different secret', () => {
    const originalSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = 'different-secret';
    resetEnvForTesting();
    const other = new JwtService();
    const token = other.sign({ sub: 'user-123', role: 'customer' });
    process.env.JWT_SECRET = originalSecret;
    resetEnvForTesting();
    expect(() => service.verify(token)).toThrow('Invalid or expired token');
  });

  it('returns null for an undecodable token', () => {
    expect(service.decodeUnverified('not.a.jwt')).toBeNull();
  });

  it('decodes without verifying', () => {
    const token = service.sign({ sub: 'user-123', role: 'admin' });
    const decoded = service.decodeUnverified(token);
    expect(decoded?.sub).toBe('user-123');
    expect(decoded?.role).toBe('admin');
  });
});
