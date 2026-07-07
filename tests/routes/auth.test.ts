import { resetEnvForTesting } from "../../src/config/env";
import { createApp } from "../../src/app";
import request from "supertest";
import jwt from "jsonwebtoken";
import { userRepository } from "../../src/repositories/userRepository";
import { hashPassword, verifyPassword } from "../../src/utils/password";

jest.mock("../../src/repositories/userRepository", () => ({
  userRepository: {
    findByEmail: jest.fn(),
    create: jest.fn(),
  },
}));

jest.mock("../../src/utils/password", () => ({
  hashPassword: jest.fn().mockResolvedValue("hashed-password"),
  verifyPassword: jest.fn(),
}));

const mockUserRepository = userRepository as jest.Mocked<typeof userRepository>;
const mockVerifyPassword = verifyPassword as jest.Mock;
const mockHashPassword = hashPassword as jest.Mock;

describe("POST /auth/register", () => {
  beforeEach(() => {
    resetEnvForTesting();
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/ecommerce_api";
    process.env.JWT_SECRET = "test-secret-do-not-use-in-production";
    process.env.JWT_EXPIRES_IN = "1h";
    jest.clearAllMocks();
    mockHashPassword.mockResolvedValue("hashed-password");
    mockVerifyPassword.mockResolvedValue(true);

    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.create.mockResolvedValue({
      id: "user-123",
      email: "alice@example.com",
      name: "Alice",
      role: "customer",
      passwordHash: "hashed",
    } as never);
  });

  const decodeToken = (token: string) =>
    jwt.decode(token) as { sub?: string; role?: string } | null;

  it("registers a new customer, hashes the password, and issues a token", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/auth/register")
      .send({ email: "alice@example.com", password: "secret1234", name: "Alice" });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("success");
    expect(res.body.statusCode).toBe(201);
    expect(res.body.data.user).toEqual({
      id: "user-123",
      email: "alice@example.com",
      name: "Alice",
      role: "customer",
    });
    expect(typeof res.body.data.accessToken).toBe("string");
    expect(res.body.data.accessToken.length).toBeGreaterThan(0);

    const decoded = decodeToken(res.body.data.accessToken);
    expect(decoded?.sub).toBe("user-123");
    expect(decoded?.role).toBe("customer");

    expect(mockUserRepository.findByEmail).toHaveBeenCalledWith("alice@example.com");
    expect(mockHashPassword).toHaveBeenCalledWith("secret1234");
    expect(mockUserRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "alice@example.com",
        name: "Alice",
        role: "customer",
        passwordHash: "hashed-password",
      }),
    );
  });

  it("rejects duplicate email with 409", async () => {
    mockUserRepository.findByEmail.mockResolvedValue({
      id: "user-123",
      email: "alice@example.com",
    } as never);

    const app = createApp();
    const res = await request(app)
      .post("/auth/register")
      .send({ email: "alice@example.com", password: "secret1234" });

    expect(res.status).toBe(409);
    expect(res.body.status).toBe("error");
    expect(res.body.statusCode).toBe(409);
    expect(mockUserRepository.create).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid input", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/auth/register")
      .send({ email: "not-email", password: "short" });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe("error");
    expect(res.body.statusCode).toBe(400);
    expect(res.body.errors).toBeDefined();
    expect(mockUserRepository.create).not.toHaveBeenCalled();
  });

  it("rejects passwords shorter than 8 characters", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/auth/register")
      .send({ email: "alice@example.com", password: "short" });

    expect(res.status).toBe(400);
    const field = res.body.errors.map((e: { field: string }) => e.field);
    expect(field).toContain("password");
  });

  it("does not return the password hash in the response", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/auth/register")
      .send({ email: "alice@example.com", password: "secret1234" });

    const body = JSON.stringify(res.body);
    expect(body).not.toContain("secret1234");
    expect(body).not.toContain("hashed");
  });
});

describe("POST /auth/login", () => {
  beforeEach(() => {
    resetEnvForTesting();
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/ecommerce_api";
    process.env.JWT_SECRET = "test-secret-do-not-use-in-production";
    process.env.JWT_EXPIRES_IN = "1h";
    jest.clearAllMocks();

    mockUserRepository.findByEmail.mockResolvedValue({
      id: "user-123",
      email: "alice@example.com",
      name: "Alice",
      role: "customer",
      passwordHash: "hashed-password",
    } as never);
    mockVerifyPassword.mockResolvedValue(true);
  });

  const decodeToken = (token: string) =>
    jwt.decode(token) as { sub?: string; role?: string } | null;

  it("issues a token for valid credentials", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "alice@example.com", password: "secret1234" });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("success");
    expect(res.body.statusCode).toBe(200);
    expect(res.body.data.user.email).toBe("alice@example.com");
    expect(typeof res.body.data.accessToken).toBe("string");
    expect(res.body.data.accessToken.length).toBeGreaterThan(0);

    const decoded = decodeToken(res.body.data.accessToken);
    expect(decoded?.sub).toBe("user-123");
    expect(decoded?.role).toBe("customer");

    expect(mockUserRepository.findByEmail).toHaveBeenCalledWith("alice@example.com");
    expect(mockVerifyPassword).toHaveBeenCalledWith("secret1234", "hashed-password");
  });

  it("rejects wrong password with the same message as a missing user", async () => {
    mockVerifyPassword.mockResolvedValue(false);

    const app = createApp();
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "alice@example.com", password: "wrong-password" });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid credentials");
    expect(mockVerifyPassword).toHaveBeenCalled();
  });

  it("rejects a missing user with the same message as wrong password", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);

    const app = createApp();
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "nobody@example.com", password: "secret1234" });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid credentials");
    expect(mockVerifyPassword).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid input", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "not-email", password: "" });

    expect(res.status).toBe(400);
    expect(res.body.statusCode).toBe(400);
    expect(mockUserRepository.findByEmail).not.toHaveBeenCalled();
  });
});
