import { PrismaClient, Prisma, User } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { AlreadyExistsError, NotFoundError } from "../errors";

/**
 * Data-access for users. Contains only persistence logic; validation,
 * password hashing, and authorization live in the service layer.
 */
export class UserRepository {
  constructor(private readonly client: PrismaClient = prisma) {}

  async create(data: {
    email: string;
    passwordHash: string;
    name?: string;
    role?: string;
  }): Promise<User> {
    const id = crypto.randomUUID();
    try {
      return await this.client.user.create({
        data: {
          id,
          email: data.email,
          passwordHash: data.passwordHash,
          name: data.name,
          role: data.role ?? "customer",
        },
      });
    } catch (error) {
      if (
        error instanceof Object &&
        (error as Prisma.PrismaClientKnownRequestError).code === "P2002"
      ) {
        throw new AlreadyExistsError("User", "email", data.email);
      }
      throw error;
    }
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.client.user.findUnique({ where: { email } });
  }

  async findById(id: string): Promise<User | null> {
    return this.client.user.findUnique({ where: { id } });
  }

  async update(
    id: string,
    data: { name?: string; role?: string },
  ): Promise<User> {
    const existing = await this.client.user.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError("User", id);
    }
    return this.client.user.update({ where: { id }, data });
  }
}

export const userRepository = new UserRepository();
