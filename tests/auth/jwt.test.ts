import { JwtService, TokenClaims } from "../../src/auth/jwt";
import type { EnvConfig } from "../../src/config/env";

describe("JWT token service", () => {
  const env = {
    PORT: 3000,
    DATABASE_URL: "postgresql://user:pass@localhost:5432/ecommerce_api",
    JWT_SECRET: "test-secret-do-not-use-in-production",
    JWT_EXPIRES_IN: "1h",
    NODE_ENV: "test",
  } as EnvConfig;

  const service = new JwtService(env);

  it("signs and verifies a token with sub and role claims", () => {
    const claims: TokenClaims = { sub: "user-123", role: "customer" };
    const token = service.sign(claims);
    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3);

    const verified = service.verify(token);
    expect(verified.sub).toBe("user-123");
    expect(verified.role).toBe("customer");
  });

  it("rejects a tampered token", () => {
    const token = service.sign({ sub: "user-123", role: "customer" });
    const tampered = token.slice(0, -5) + "XXXXX";
    expect(() => service.verify(tampered)).toThrow("Invalid or expired token");
  });

  it("rejects a token signed with a different secret", () => {
    const other = new JwtService({
      ...env,
      JWT_SECRET: "different-secret",
    });
    const token = other.sign({ sub: "user-123", role: "customer" });
    expect(() => service.verify(token)).toThrow("Invalid or expired token");
  });

  it("returns null for an undecodable token", () => {
    expect(service.decodeUnverified("not.a.jwt")).toBeNull();
  });

  it("decodes without verifying", () => {
    const token = service.sign({ sub: "user-123", role: "admin" });
    const decoded = service.decodeUnverified(token);
    expect(decoded?.sub).toBe("user-123");
    expect(decoded?.role).toBe("admin");
  });
});
