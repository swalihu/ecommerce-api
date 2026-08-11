import { resetEnvForTesting } from "../../src/config/env";
import { createApp } from "../../src/app";
import request from "supertest";
import jwt from "jsonwebtoken";
import { cartService } from "../../src/services/cartService";

jest.mock("../../src/services/cartService", () => ({
  cartService: {
    list: jest.fn(),
    add: jest.fn(),
    updateQuantity: jest.fn(),
    remove: jest.fn(),
  },
}));

const mockCartService = cartService as jest.Mocked<typeof cartService>;

const productId = "550e8400-e29b-41d4-a716-446655440000";

const makeToken = (userId: string, role: string = "customer") => {
  process.env.JWT_SECRET = "test-secret-do-not-use-in-production";
  return jwt.sign(
    { sub: userId, role },
    process.env.JWT_SECRET!,
    { issuer: "ecommerce-api", audience: "ecommerce-api" },
  );
};

describe("POST /cart/items", () => {
  beforeEach(() => {
    resetEnvForTesting();
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/ecommerce_api";
    process.env.JWT_SECRET = "test-secret-do-not-use-in-production";
    process.env.JWT_EXPIRES_IN = "1h";
    jest.clearAllMocks();

    mockCartService.list.mockResolvedValue({
      userId: "user-1",
      items: [],
      total: 0,
    });
    mockCartService.add.mockResolvedValue({
      userId: "user-1",
      items: [],
      total: 0,
    });
    mockCartService.updateQuantity.mockResolvedValue({
      userId: "user-1",
      items: [],
      total: 0,
    });
    mockCartService.remove.mockResolvedValue({
      userId: "user-1",
      items: [],
      total: 0,
    });
  });

  it("requires authentication", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/cart/items")
      .send({ productId: productId, quantity: 1 });

    expect(res.status).toBe(401);
  });

  it("adds an item for the authenticated user", async () => {
    const app = createApp();
    const token = makeToken("user-1");
    const res = await request(app)
      .post("/cart/items")
      .set("Authorization", `Bearer ${token}`)
      .send({ productId: productId, quantity: 2 });

    expect(res.status).toBe(200);
    expect(mockCartService.add).toHaveBeenCalledWith({
      userId: "user-1",
      productId: productId,
      quantity: 2,
    });
  });

  it("rejects invalid input with 400", async () => {
    const app = createApp();
    const token = makeToken("user-1");
    const res = await request(app)
      .post("/cart/items")
      .set("Authorization", `Bearer ${token}`)
      .send({ productId: "not-a-uuid", quantity: 0 });

    expect(res.status).toBe(400);
    expect(mockCartService.add).not.toHaveBeenCalled();
  });
});

describe("GET /cart", () => {
  it("requires authentication", async () => {
    const app = createApp();
    const res = await request(app).get("/cart");

    expect(res.status).toBe(401);
  });

  it("returns the authenticated user's cart", async () => {
    const app = createApp();
    const token = makeToken("user-1");
    const res = await request(app)
      .get("/cart")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(mockCartService.list).toHaveBeenCalledWith("user-1");
    expect(res.body.data.userId).toBe("user-1");
  });
});

describe("PUT /cart/items/:productId", () => {
  it("requires authentication", async () => {
    const app = createApp();
    const res = await request(app)
      .put(`/cart/items/${productId}`)
      .send({ quantity: 3 });

    expect(res.status).toBe(401);
  });

  it("updates the quantity for the authenticated user", async () => {
    const app = createApp();
    const token = makeToken("user-1");
    const res = await request(app)
      .put(`/cart/items/${productId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ quantity: 3 });

    expect(res.status).toBe(200);
    expect(mockCartService.updateQuantity).toHaveBeenCalledWith({
      userId: "user-1",
      productId: productId,
      quantity: 3,
    });
  });
});

describe("DELETE /cart/items/:productId", () => {
  it("requires authentication", async () => {
    const app = createApp();
    const res = await request(app)
      .delete(`/cart/items/${productId}`);

    expect(res.status).toBe(401);
  });

  it("removes the item for the authenticated user", async () => {
    const app = createApp();
    const token = makeToken("user-1");
    const res = await request(app)
      .delete(`/cart/items/${productId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(mockCartService.remove).toHaveBeenCalledWith({
      userId: "user-1",
      productId: productId,
    });
  });

  it("is scoped to the authenticated user (cannot access another user's cart)", async () => {
    const app = createApp();
    const token = makeToken("user-1");
    const res = await request(app)
      .get("/cart")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    // cartService.list is called with the token's userId, not another user's.
    expect(mockCartService.list).toHaveBeenCalledWith("user-1");
    expect(mockCartService.list).not.toHaveBeenCalledWith("user-2");
  });
});
