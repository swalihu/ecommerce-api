import { userRepository } from "../repositories/userRepository";
import { hashPassword, verifyPassword } from "../utils/password";
import { JwtService } from "./jwt";
import { AppError, AlreadyExistsError } from "../errors";

export interface RegisteredUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
}

export interface RegisterResult {
  user: RegisteredUser;
  accessToken: string;
  expiresIn: number;
}

export class AuthService {
  constructor(private readonly jwt: JwtService = new JwtService()) {}

  async register(data: {
    email: string;
    password: string;
    name?: string;
  }): Promise<RegisterResult> {
    const existing = await userRepository.findByEmail(data.email);
    if (existing) {
      throw new AlreadyExistsError("User", "email", data.email);
    }

    const passwordHash = await hashPassword(data.password);
    const user = await userRepository.create({
      email: data.email,
      passwordHash,
      name: data.name,
      role: "customer",
    });

    const accessToken = this.jwt.sign({ sub: user.id, role: user.role });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      accessToken,
      expiresIn: this.jwtExpiresInSeconds(),
    };
  }

  async login(data: {
    email: string;
    password: string;
  }): Promise<RegisterResult> {
    const user = await userRepository.findByEmail(data.email);
    if (!user) {
      throw new AppError("Invalid credentials", 401);
    }

    const valid = await verifyPassword(data.password, user.passwordHash);
    if (!valid) {
      throw new AppError("Invalid credentials", 401);
    }

    const accessToken = this.jwt.sign({ sub: user.id, role: user.role });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      accessToken,
      expiresIn: this.jwtExpiresInSeconds(),
    };
  }

  private jwtExpiresInSeconds(): number {
    // JWT_EXPIRES_IN like "7d" or "1h"; parse a trailing number of days/hours.
    const match = /^(\d+)([dhms])$/.exec(this.jwt.expiresIn);
    if (!match) {
      return 7 * 24 * 60 * 60;
    }
    const value = Number(match[1]);
    const unit = match[2];
    switch (unit) {
      case "s":
        return value;
      case "m":
        return value * 60;
      case "h":
        return value * 60 * 60;
      case "d":
        return value * 24 * 60 * 60;
    }
    return 7 * 24 * 60 * 60;
  }
}

export const authService = new AuthService();
