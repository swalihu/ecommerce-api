import type { Response } from 'express';
import { requireOwnership } from '../../src/middleware/ownership';
import type { AuthenticatedRequest } from '../../src/middleware/auth';
import { AppError } from '../../src/errors';

const mockResponse = () => {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  } as unknown as Response;
  return res;
};

describe('resource ownership middleware', () => {
  it('allows an admin to access any resource', () => {
    const getOwnerId = () => 'other-user';
    const req = {
      user: { id: 'admin-1', role: 'admin' },
    } as unknown as AuthenticatedRequest;
    const res = mockResponse();
    const next = jest.fn();

    requireOwnership(getOwnerId)(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.json).not.toHaveBeenCalled();
  });

  it('allows a customer to access their own resource', () => {
    const getOwnerId = () => 'user-1';
    const req = {
      user: { id: 'user-1', role: 'customer' },
    } as unknown as AuthenticatedRequest;
    const res = mockResponse();
    const next = jest.fn();

    requireOwnership(getOwnerId)(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  it("denies a customer access to another user's resource", () => {
    const getOwnerId = () => 'user-2';
    const req = {
      user: { id: 'user-1', role: 'customer' },
    } as unknown as AuthenticatedRequest;
    const res = mockResponse();
    const next = jest.fn();

    requireOwnership(getOwnerId)(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0] as AppError;
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(403);
    expect(err.message).toBe('Insufficient permissions');
  });

  it('requires authentication', () => {
    const getOwnerId = () => 'user-1';
    const req = {} as unknown as AuthenticatedRequest;
    const res = mockResponse();
    const next = jest.fn();

    requireOwnership(getOwnerId)(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0] as AppError;
    expect(err.statusCode).toBe(401);
    expect(err.message).toBe('Authentication required');
  });

  it('denies access when no owner id can be determined', () => {
    const getOwnerId = () => undefined;
    const req = {
      user: { id: 'user-1', role: 'customer' },
    } as unknown as AuthenticatedRequest;
    const res = mockResponse();
    const next = jest.fn();

    requireOwnership(getOwnerId)(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0] as AppError;
    expect(err.statusCode).toBe(403);
  });
});
