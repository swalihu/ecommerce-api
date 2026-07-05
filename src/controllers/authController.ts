import { Request, Response } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate";
import { authService } from "../auth/authService";
import { asyncHandler } from "../middleware/errorHandler";

const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters"),
  name: z.string().min(1).max(200).optional(),
});

type RegisterBody = z.infer<typeof registerSchema>;

export const registerValidation = validate(registerSchema, "body");

export const register = asyncHandler(async (req: Request, res: Response) => {
  const body = (req.validated?.body as RegisterBody) ?? {};
  const result = await authService.register({
    email: body.email,
    password: body.password,
    name: body.name,
  });

  res.status(201).json({
    status: "success",
    statusCode: 201,
    data: {
      user: result.user,
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
    },
  });
});
