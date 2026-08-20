import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { validate } from '../../src/middleware/validate';

const schema = z.object({
  email: z.string().email(),
  age: z.number().int().nonnegative(),
});

type MockedResponse = {
  status: jest.Mock;
  json: jest.Mock;
};

const mockResponse = () =>
  ({
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  }) as unknown as MockedResponse;

describe('request validation middleware', () => {
  it('passes validated data to req.validated and calls next for valid input', () => {
    const req = { body: { email: 'alice@example.com', age: 30 } } as unknown as Request;
    const res = mockResponse();
    const next = jest.fn() as unknown as NextFunction;

    validate(schema)(req, res as unknown as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.json).not.toHaveBeenCalled();
    expect(req.validated?.body).toEqual({ email: 'alice@example.com', age: 30 });
  });

  it('returns 400 with field-level errors for invalid input', () => {
    const req = { body: { email: 'not-email', age: -5 } } as unknown as Request;
    const res = mockResponse();
    const next = jest.fn() as unknown as NextFunction;

    validate(schema)(req, res as unknown as Response, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'error',
        statusCode: 400,
        message: 'Validation failed',
      })
    );
    expect(next).not.toHaveBeenCalled();

    const body = res.json.mock.calls[0][0] as { errors: Array<{ field: string }> };
    const fields = body.errors.map((e) => e.field);
    expect(fields).toContain('email');
    expect(fields).toContain('age');
  });

  it('reports a missing required field', () => {
    const req = { body: { age: 30 } } as unknown as Request;
    const res = mockResponse();
    const next = jest.fn() as unknown as NextFunction;

    validate(schema)(req, res as unknown as Response, next);

    expect(res.status).toHaveBeenCalledWith(400);
    const body = res.json.mock.calls[0][0] as { errors: Array<{ field: string }> };
    expect(body.errors.some((e) => e.field === 'email')).toBe(true);
    expect(next).not.toHaveBeenCalled();
  });

  it('does not expose internal implementation details', () => {
    const req = { body: {} } as unknown as Request;
    const res = mockResponse();

    validate(schema)(req, res as unknown as Response, jest.fn() as unknown as NextFunction);

    const payload = JSON.stringify(res.json.mock.calls[0][0]);
    expect(payload).not.toContain('stack');
    expect(payload).not.toContain('ZodError');
    expect(payload).toContain('Validation failed');
  });
});
