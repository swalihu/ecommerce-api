import type { PrismaClient } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import { UserRepository } from '../../src/repositories/userRepository';
import { AlreadyExistsError, NotFoundError } from '../../src/errors';

const makeUser = (
  overrides: Partial<{
    id: string;
    email: string;
    passwordHash: string;
    name: string | null;
    role: string;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
) => ({
  id: 'user-123',
  email: 'alice@example.com',
  passwordHash: 'hashed-password',
  name: 'Alice',
  role: 'customer',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
});

const mockPrismaUser = {
  create: jest.fn(),
  findUnique: jest.fn(),
  update: jest.fn(),
};

const mockPrisma = { user: mockPrismaUser } as unknown as PrismaClient;

describe('UserRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('creates and returns a user with default role', async () => {
      const repo = new UserRepository(mockPrisma);
      const input = { email: 'alice@example.com', passwordHash: 'hash' };
      const created = makeUser({ email: input.email });
      mockPrismaUser.create.mockResolvedValue(created);

      const result = await repo.create(input);

      expect(mockPrismaUser.create).toHaveBeenCalledWith({
        data: {
          id: expect.any(String),
          email: input.email,
          passwordHash: input.passwordHash,
          name: undefined,
          role: 'customer',
        },
      });
      expect(result).toEqual(created);
    });

    it('throws AlreadyExistsError when email is taken (P2002)', async () => {
      const repo = new UserRepository(mockPrisma);
      const p2002 = new Error('Unique constraint failed') as Prisma.PrismaClientKnownRequestError;
      p2002.code = 'P2002';
      mockPrismaUser.create.mockRejectedValue(p2002);

      await expect(
        repo.create({ email: 'alice@example.com', passwordHash: 'hash' })
      ).rejects.toThrow(AlreadyExistsError);
    });
  });

  describe('findByEmail', () => {
    it('returns the user when found', async () => {
      const repo = new UserRepository(mockPrisma);
      const user = makeUser();
      mockPrismaUser.findUnique.mockResolvedValue(user);

      const result = await repo.findByEmail('alice@example.com');

      expect(mockPrismaUser.findUnique).toHaveBeenCalledWith({
        where: { email: 'alice@example.com' },
      });
      expect(result).toEqual(user);
    });

    it('returns null when not found', async () => {
      const repo = new UserRepository(mockPrisma);
      mockPrismaUser.findUnique.mockResolvedValue(null);

      const result = await repo.findByEmail('nobody@example.com');

      expect(result).toBeNull();
    });
  });

  describe('findById', () => {
    it('returns the user when found', async () => {
      const repo = new UserRepository(mockPrisma);
      const user = makeUser();
      mockPrismaUser.findUnique.mockResolvedValue(user);

      const result = await repo.findById('user-123');

      expect(mockPrismaUser.findUnique).toHaveBeenCalledWith({
        where: { id: 'user-123' },
      });
      expect(result).toEqual(user);
    });

    it('returns null when not found', async () => {
      const repo = new UserRepository(mockPrisma);
      mockPrismaUser.findUnique.mockResolvedValue(null);

      const result = await repo.findById('missing');

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('updates and returns the user when it exists', async () => {
      const repo = new UserRepository(mockPrisma);
      const existing = makeUser();
      const updated = makeUser({ name: 'Alice Smith' });
      mockPrismaUser.findUnique.mockResolvedValue(existing);
      mockPrismaUser.update.mockResolvedValue(updated);

      const result = await repo.update('user-123', { name: 'Alice Smith' });

      expect(mockPrismaUser.update).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        data: { name: 'Alice Smith' },
      });
      expect(result).toEqual(updated);
    });

    it('throws NotFoundError when the user does not exist', async () => {
      const repo = new UserRepository(mockPrisma);
      mockPrismaUser.findUnique.mockResolvedValue(null);

      await expect(repo.update('missing', { name: 'Nope' })).rejects.toThrow(NotFoundError);
      expect(mockPrismaUser.update).not.toHaveBeenCalled();
    });
  });
});
