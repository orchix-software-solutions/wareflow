import { z } from "zod";

/**
 * Parses a boolean from an environment string. `z.coerce.boolean()` cannot be
 * used here: it delegates to `Boolean(value)`, so any non-empty string —
 * including the literal `"false"` — coerces to `true`.
 */
const booleanFromEnv = (defaultValue: boolean) =>
  z
    .enum(["true", "false", "1", "0"])
    .default(defaultValue ? "true" : "false")
    .transform((value) => value === "true" || value === "1");

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().default(3001),

  DATABASE_URL: z.string().startsWith("postgres"),
  /** Owner role used only by db:migrate; falls back to DATABASE_URL. */
  MIGRATION_DATABASE_URL: z.string().startsWith("postgres").optional(),
  REDIS_URL: z.string().default("redis://localhost:6379"),

  ALLOWED_ORIGINS: z.string().default("http://localhost:3000"),

  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),

  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().default("1d"),

  ALLOW_DEMO_OTP: booleanFromEnv(false),
  // Only for local dev/tests where webhook receivers run on localhost.
  WEBHOOK_ALLOW_PRIVATE: booleanFromEnv(false),
  DEMO_OTP: z.string().default("123456"),

  OWNER_NAME: z.string(),
  OWNER_USERNAME: z.string(),
  OWNER_EMAIL: z.string().email(),
  OWNER_PASSWORD: z.string().min(8),

  UPLOAD_DIR: z.string().default("uploads"),
  PUBLIC_URL: z.string().optional(),

  EVOLUTION_API_URL: z.string().default("http://localhost:8080"),
  // May be empty in local dev if the Evolution instance has auth disabled.
  EVOLUTION_API_KEY: z.string().default(""),
});

export type Env = z.infer<typeof envSchema>;

function validateEnv(): Env & { PUBLIC_URL: string } {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error("❌ Invalid environment variables:");
    for (const issue of result.error.issues) {
      console.error(`  ${issue.path.join(".")}: ${issue.message}`);
    }
    process.exit(1);
  }

  // A fixed OTP lets anyone reset anyone's password: never allow it in production.
  if (result.data.NODE_ENV === "production" && result.data.ALLOW_DEMO_OTP) {
    console.error("❌ ALLOW_DEMO_OTP must be false in production");
    process.exit(1);
  }

  return {
    ...result.data,
    PUBLIC_URL: result.data.PUBLIC_URL ?? `http://localhost:${result.data.PORT}`,
  };
}

export const env: Env & { PUBLIC_URL: string } = validateEnv();
