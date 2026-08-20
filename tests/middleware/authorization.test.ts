import { authorize } from '../../src/middleware/authorization';
import type { AuthenticatedRequest } from '../../src/middleware/auth';
import { AppError } from '../../src/errors';
import type { Response } from 'express';

const mockResponse = () => {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  } as unknown as Response;
  return res;
};

describe('role-based authorization middleware', () => {
  it('allows access when the user has a required role', () => {
    const req = { user: { id: 'admin-1', role: 'admin' } } as unknown as AuthenticatedRequest;
    const res = mockResponse();
    const next = jest.fn();

    authorize('admin')(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.json).not.toHaveBeenCalled();
  });

  it('allows access when the user has any of several allowed roles', () => {
    const req = { user: { id: 'user-1', role: 'customer' } } as unknown as AuthenticatedRequest;
    const res = mockResponse();
    const next = jest.fn();

    authorize('admin', 'customer')(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  it('denies access with 403 when the user lacks the required role', () => {
    const req = { user: { id: 'user-1', role: 'customer' } } as unknown as AuthenticatedRequest;
    const res = mockResponse();
    const next = jest.fn();

    authorize('admin')(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0] as AppError;
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(403);
    expect(err.message).toBe('Insufficient permissions');
    expect(res.json).not.toHaveBeenCalled();
  });

  it('requires authentication (no user → 401)', () => {
    const req = {} as unknown as AuthenticatedRequest;
    const res = mockResponse();
    const next = jest.fn();

    authorize('admin')(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0] as AppError;
    expect(err.statusCode).toBe(401);
    expect(err.message).toBe('Authentication required');
  });
});
