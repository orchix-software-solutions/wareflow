-- Tokens issued before a password change are rejected (see apps/api/src/infra/auth.middleware.ts).
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "password_changed_at" timestamptz;
