import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().nonnegative().optional().default(3000),
  DATABASE_URL: z.string().url("DATABASE_URL must be a valid URL"),
  JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),
  JWT_EXPIRES_IN: z.string().min(1, "JWT_EXPIRES_IN is required").default("7d"),
  NODE_ENV: z
    .enum(["development", "production", "test"] as const)
    .default("development"),
});

export type EnvConfig = z.infer<typeof envSchema>;

let cached: EnvConfig | null = null;

/**
 * Load and validate the runtime environment.
 *
 * Required variables (DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN) must be present.
 * Errors name the missing/invalid variable but never expose secret values.
 * Results are cached; use resetEnvForTesting() to clear between test cases.
 */
export function loadEnv(): EnvConfig {
  if (cached) return cached;
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const missing = result.error.issues
      .map((issue) => issue.path.join("."))
      .join(", ");
    throw new Error(
      `Missing or invalid required environment variables: ${missing}`
    );
  }
  cached = result.data;
  return cached;
}

/** Clear the cached config so loadEnv() re-reads process.env (tests only). */
export function resetEnvForTesting(): void {
  cached = null;
}
