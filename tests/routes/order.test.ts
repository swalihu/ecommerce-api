import { resetEnvForTesting } from "../../src/config/env";
import { createApp } from "../../src/app";
import request from "supertest";
import jwt from "jsonwebtoken";
import { orderRepository } from "../../src/repositories/orderRepository";

jest.mock("../../src/repositories/orderRepository", () => ({
  orderRepository: {
    placeOrder: jest.fn(),
    findByUser: jest.fn(),
    findById: jest.fn(),
    findByIdAny: jest.fn(),
    updateStatus: jest.fn(),
  },
}));

const mockOrderRepository = orderRepository as jest.Mocked<
  typeof orderRepository
>;

const orderId = "550e8400-e29b-41d4-a716-446655440001";

const makeToken = (userId: string, role: string = "customer") => {
  process.env.JWT_SECRET = "test-secret-do-not-use-in-production";
  return jwt.sign(
    { sub: userId, role },
    process.env.JWT_SECRET!,
    { issuer: "ecommerce-api", audience: "ecommerce-api" },
  );
};

describe("GET /orders", () => {
  beforeEach(() => {
    resetEnvForTesting();
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/ecommerce_api";
    process.env.JWT_SECRET = "test-secret-do-not-use-in-production";
    process.env.JWT_EXPIRES_IN = "1h";
    jest.clearAllMocks();

    mockOrderRepository.findByUser.mockResolvedValue({
      data: [],
      total: 0,
      page: 1,
      pageSize: 20,
    });
  });

  it("requires authentication", async () => {
    const app = createApp();
    const res = await request(app).get("/orders");

    expect(res.status).toBe(401);
  });

  it("returns the authenticated user's orders", async () => {
    const app = createApp();
    const token = makeToken("user-1");
    const res = await request(app)
      .get("/orders")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(mockOrderRepository.findByUser).toHaveBeenCalledWith("user-1", {
      page: 1,
      pageSize: 20,
    });
    expect(res.body.data.data).toEqual([]);
  });
});

describe("GET /orders/:id", () => {
  it("requires authentication", async () => {
    const app = createApp();
    const res = await request(app).get(`/orders/${orderId}`);

    expect(res.status).toBe(401);
  });

  it("returns the order to its owner", async () => {
    const app = createApp();
    const token = makeToken("user-1");
    const order = {
      id: orderId,
      userId: "user-1",
      status: "pending",
      total: 20,
      items: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockOrderRepository.findById.mockResolvedValue(order as any);

    const res = await request(app)
      .get(`/orders/${orderId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(mockOrderRepository.findById).toHaveBeenCalledWith(orderId, "user-1");
    expect(res.body.data.id).toBe(orderId);
  });

  it("returns 404 for another user's order", async () => {
    const app = createApp();
    const token = makeToken("user-1");
    mockOrderRepository.findById.mockResolvedValue(null);

    const res = await request(app)
      .get(`/orders/${orderId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it("allows an admin to access any order", async () => {
    const app = createApp();
    const token = makeToken("admin-1", "admin");
    const order = {
      id: orderId,
      userId: "user-2",
      status: "paid",
      total: 30,
      items: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockOrderRepository.findByIdAny.mockResolvedValue(order as any);

    const res = await request(app)
      .get(`/orders/${orderId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(mockOrderRepository.findByIdAny).toHaveBeenCalledWith(orderId);
    expect(res.body.data.id).toBe(orderId);
  });
});

describe("PATCH /orders/:id/status", () => {
  beforeEach(() => {
    resetEnvForTesting();
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/ecommerce_api";
    process.env.JWT_SECRET = "test-secret-do-not-use-in-production";
    process.env.JWT_EXPIRES_IN = "1h";
    jest.clearAllMocks();
  });

  it("requires authentication", async () => {
    const app = createApp();
    const res = await request(app)
      .patch(`/orders/${orderId}/status`)
      .send({ status: "paid" });

    expect(res.status).toBe(401);
  });

  it("requires admin role", async () => {
    const app = createApp();
    const token = makeToken("user-1", "customer");
    const res = await request(app)
      .patch(`/orders/${orderId}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "paid" });

    expect(res.status).toBe(403);
  });

  it("updates order status as admin", async () => {
    const app = createApp();
    const token = makeToken("admin-1", "admin");
    const updated = {
      id: orderId,
      userId: "user-1",
      status: "paid",
      total: 20,
      items: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockOrderRepository.updateStatus.mockResolvedValue(updated as any);

    const res = await request(app)
      .patch(`/orders/${orderId}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "paid" });

    expect(res.status).toBe(200);
    expect(mockOrderRepository.updateStatus).toHaveBeenCalledWith(
      orderId,
      "paid",
    );
    expect(res.body.data.status).toBe("paid");
  });

  it("rejects invalid status transitions", async () => {
    const app = createApp();
    const token = makeToken("admin-1", "admin");
    mockOrderRepository.updateStatus.mockRejectedValue(
      new Error('Invalid status transition from "shipped" to "pending"'),
    );

    const res = await request(app)
      .patch(`/orders/${orderId}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "pending" });

    expect(res.status).toBe(500);
    expect(res.body.message).toBe(
      'Invalid status transition from "shipped" to "pending"',
    );
  });

  it("rejects invalid status value with 400", async () => {
    const app = createApp();
    const token = makeToken("admin-1", "admin");
    const res = await request(app)
      .patch(`/orders/${orderId}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "invalid_status" });

    expect(res.status).toBe(400);
  });
});
