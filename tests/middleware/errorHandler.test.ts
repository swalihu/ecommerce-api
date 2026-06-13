import { AppError, asyncHandler, errorHandler, notFound } from "../../src/middleware/errorHandler";
import { Request, Response, NextFunction } from "express";

type MockedResponse = {
  status: jest.Mock;
  json: jest.Mock;
};

const mockResponse = () =>
  ({
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  } as unknown as MockedResponse);

describe("error handling middleware", () => {
  it("notFound produces a 404 AppError", () => {
    const next = jest.fn() as unknown as jest.MockedFunction<NextFunction>;
    notFound({} as Request, {} as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0] as unknown as AppError;
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(404);
    expect(err.message).toBe("Not found");
  });

  it("maps an AppError to its status code and message", () => {
    const res = mockResponse();
    const next = jest.fn() as unknown as NextFunction;

    errorHandler(
      new AppError("bad request", 400),
      {} as Request,
      res as unknown as Response,
      next
    );

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "error",
        statusCode: 400,
        message: "bad request",
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it("maps unexpected errors to 500 without leaking the stack in production", () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";

    const res = mockResponse();
    const next = jest.fn() as unknown as NextFunction;

    errorHandler(
      new Error("boom"),
      {} as Request,
      res as unknown as Response,
      next
    );

    expect(res.status).toHaveBeenCalledWith(500);
    const body = res.json.mock.calls[0][0] as Record<string, unknown>;
    expect(body.status).toBe("error");
    expect(body.statusCode).toBe(500);
    expect(body.message).toBe("Internal server error");
    expect(body.stack).toBeUndefined();
    expect(next).not.toHaveBeenCalled();

    process.env.NODE_ENV = originalEnv;
  });

  it("includes the stack trace outside of production", () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "development";

    const res = mockResponse();
    errorHandler(
      new Error("boom"),
      {} as Request,
      res as unknown as Response,
      jest.fn() as unknown as NextFunction
    );

    const body = res.json.mock.calls[0][0] as Record<string, unknown>;
    expect(body.stack).toBeDefined();

    process.env.NODE_ENV = originalEnv;
  });

  it("asyncHandler forwards thrown errors to next", async () => {
    const next = jest.fn() as unknown as jest.MockedFunction<NextFunction>;
    const handler = asyncHandler(async () => {
      throw new AppError("db down", 503);
    });

    await handler({} as Request, {} as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0] as unknown as AppError;
    expect(err.statusCode).toBe(503);
    expect(err.message).toBe("db down");
  });
});
