import { resetEnvForTesting } from '../../src/config/env';
import type { Response } from 'express';
import { jwtService } from '../../src/auth/jwt';
import type { AuthenticatedRequest } from '../../src/middleware/auth';
import { authenticate } from '../../src/middleware/auth';
import { AppError } from '../../src/errors';

const mockResponse = () => {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  } as unknown as Response;
  return res;
};

describe('JWT authentication middleware', () => {
  beforeEach(() => {
    resetEnvForTesting();
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/ecommerce_api';
    process.env.JWT_SECRET = 'test-secret-do-not-use-in-production';
    process.env.JWT_EXPIRES_IN = '1h';
    process.env.NODE_ENV = 'test';
  });

  it('attaches the authenticated principal for a valid bearer token', () => {
    const token = jwtService.sign({ sub: 'user-1', role: 'customer' });
    const req = {
      headers: { authorization: `Bearer ${token}` },
    } as unknown as AuthenticatedRequest;
    const res = mockResponse();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toEqual({ id: 'user-1', role: 'customer' });
    expect(res.json).not.toHaveBeenCalled();
  });

  it('attaches an admin principal for a valid admin token', () => {
    const token = jwtService.sign({ sub: 'admin-1', role: 'admin' });
    const req = {
      headers: { authorization: `Bearer ${token}` },
    } as unknown as AuthenticatedRequest;
    const res = mockResponse();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toEqual({ id: 'admin-1', role: 'admin' });
  });

  it('rejects a missing authorization header', () => {
    const req = { headers: {} } as unknown as AuthenticatedRequest;
    const res = mockResponse();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0] as AppError;
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(401);
    expect(err.message).toBe('Missing or invalid token');
    expect(res.json).not.toHaveBeenCalled();
  });

  it('rejects a malformed authorization header', () => {
    const req = {
      headers: { authorization: 'Token abc123' },
    } as unknown as AuthenticatedRequest;
    const res = mockResponse();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0] as AppError;
    expect(err.statusCode).toBe(401);
  });

  it('rejects a tampered token', () => {
    const token = jwtService.sign({ sub: 'user-1', role: 'customer' });
    const tampered = token.slice(0, -5) + 'XXXXX';
    const req = {
      headers: { authorization: `Bearer ${tampered}` },
    } as unknown as AuthenticatedRequest;
    const res = mockResponse();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0] as AppError;
    expect(err.statusCode).toBe(401);
    expect(err.message).toBe('Invalid or expired token');
  });
});
