import { resetEnvForTesting } from "../../src/config/env";
import { createApp } from "../../src/app";
import request from "supertest";

describe("GET /health", () => {
  beforeEach(() => {
    resetEnvForTesting();
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/ecommerce_api";
    process.env.JWT_SECRET = "test-secret-do-not-use-in-production";
    process.env.JWT_EXPIRES_IN = "1h";
  });

  it("returns a stable ok response with status 200", async () => {
    const app = createApp();
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.service).toBe("ecommerce-api");
  });

  it("does not leak environment secrets", async () => {
    process.env.JWT_SECRET = "super-secret-value-that-must-not-leak";
    const app = createApp();
    const res = await request(app).get("/health");

    const body = JSON.stringify(res.body);
    expect(body).not.toContain("super-secret-value-that-must-not-leak");
    expect(body).not.toContain("DATABASE_URL");
    expect(body).not.toContain("JWT_SECRET");
    expect(body).not.toContain(process.env.JWT_SECRET);
  });
});
