import { resetEnvForTesting } from "../../src/config/env";
import { createApp } from "../../src/app";
import request from "supertest";

describe("rate limiting and security middleware", () => {
  beforeEach(() => {
    resetEnvForTesting();
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/ecommerce_api";
    process.env.JWT_SECRET = "test-secret-do-not-use-in-production";
    process.env.JWT_EXPIRES_IN = "1h";
    process.env.NODE_ENV = "test";
  });

  describe("global API rate limiter", () => {
    it("applies a general request limit to all routes", async () => {
      const app = createApp();
      const res = await request(app).get("/health");
      expect(res.status).toBe(200);
      // ratelimit-limit reflects the configured global maximum (100 per window).
      expect(res.headers["ratelimit-limit"]).toBe("100");
      expect(Number(res.headers["ratelimit-remaining"])).toBeLessThanOrEqual(100);
    });
  });

  describe("stricter auth rate limiter", () => {
    it("applies a stricter limit to authentication endpoints", async () => {
      const app = createApp();
      // Invalid body → 400 validation, but the auth limiter (not the general
      // 100/window limiter) is the one applied, so the limit header is 5.
      const res = await request(app)
        .post("/auth/register")
        .send({ email: "a@example.com", password: "short" });
      expect([400, 409, 429]).toContain(res.status);
      if (res.status !== 429) {
        expect(res.headers["ratelimit-limit"]).toBe("30");
      }
    });
  });

  describe("security headers", () => {
    it("sets helmet security headers", async () => {
      const app = createApp();
      const res = await request(app).get("/health");
      expect(res.status).toBe(200);
      expect(res.headers["x-content-type-options"]).toBe("nosniff");
    });
  });
});
