import { loadEnv, resetEnvForTesting, type EnvConfig } from '../../src/config/env';

const baseEnv: Partial<EnvConfig> & Record<string, string> = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/ecommerce_api',
  JWT_SECRET: 'test-secret-do-not-use-in-production',
  JWT_EXPIRES_IN: '1h',
};

function setEnv(vars: Record<string, string>): void {
  Object.assign(process.env, vars);
}

function unsetEnv(...keys: string[]): void {
  for (const key of keys) {
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
    delete process.env[key];
  }
}

describe('environment configuration', () => {
  beforeEach(() => {
    resetEnvForTesting();
    unsetEnv('DATABASE_URL', 'JWT_SECRET', 'JWT_EXPIRES_IN', 'PORT', 'NODE_ENV');
    setEnv(baseEnv);
  });

  it('loads valid configuration with defaults', () => {
    const config = loadEnv();
    expect(config.PORT).toBe(3000);
    expect(config.DATABASE_URL).toBe(baseEnv.DATABASE_URL);
    expect(config.JWT_SECRET).toBe(baseEnv.JWT_SECRET);
    expect(config.JWT_EXPIRES_IN).toBe('1h');
    expect(config.NODE_ENV).toBe('development');
  });

  it('respects explicitly provided PORT and NODE_ENV', () => {
    setEnv({ PORT: '8080', NODE_ENV: 'production' });
    const config = loadEnv();
    expect(config.PORT).toBe(8080);
    expect(config.NODE_ENV).toBe('production');
  });

  it('throws when DATABASE_URL is missing', () => {
    unsetEnv('DATABASE_URL');
    expect(() => loadEnv()).toThrow(/DATABASE_URL/);
  });

  it('throws when JWT_SECRET is missing', () => {
    unsetEnv('JWT_SECRET');
    expect(() => loadEnv()).toThrow(/JWT_SECRET/);
  });

  it('throws when DATABASE_URL is not a valid URL', () => {
    setEnv({ DATABASE_URL: 'not-a-url' });
    expect(() => loadEnv()).toThrow(/DATABASE_URL/);
  });

  it('does not expose secret values in error messages', () => {
    setEnv({ JWT_SECRET: 'super-secret-value-that-must-not-leak' });
    unsetEnv('DATABASE_URL');
    try {
      loadEnv();
      throw new Error('expected loadEnv to throw');
    } catch (error) {
      const message = String(error);
      expect(message).toContain('DATABASE_URL');
      expect(message).not.toContain('super-secret-value-that-must-not-leak');
    }
  });
});
