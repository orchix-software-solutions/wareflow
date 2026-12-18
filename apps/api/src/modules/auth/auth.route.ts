import type { FastifyInstance } from "fastify";
import { rateLimitConfig } from "@/config/rate-limit";
import { asyncHandler } from "@/core";
import { authenticate, anyUser } from "@/infra";
import {
  forgotPasswordController,
  loginController,
  logoutController,
  meController,
  registerController,
  resetPasswordController,
  verifyOtpController,
} from "./auth.controller";

export async function authRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.post(
    "/api/auth/login",
    {
      config: { rateLimit: rateLimitConfig.login },
      schema: { tags: ["Auth"], summary: "Login with username or email" },
    },
    asyncHandler(loginController),
  );

  fastify.post(
    "/api/auth/forgot-password",
    {
      config: { rateLimit: rateLimitConfig.otp },
      schema: { tags: ["Auth"], summary: "Request a password reset OTP" },
    },
    asyncHandler(forgotPasswordController),
  );

  fastify.post(
    "/api/auth/verify-otp",
    {
      config: { rateLimit: rateLimitConfig.otp },
      schema: { tags: ["Auth"], summary: "Verify a password reset OTP" },
    },
    asyncHandler(verifyOtpController),
  );

  fastify.post(
    "/api/auth/reset-password",
    {
      config: { rateLimit: rateLimitConfig.otp },
      schema: { tags: ["Auth"], summary: "Reset password using a verified OTP" },
    },
    asyncHandler(resetPasswordController),
  );

  fastify.post(
    "/api/auth/logout",
    { schema: { tags: ["Auth"], summary: "Logout the current session" } },
    asyncHandler(logoutController),
  );

  fastify.post(
    "/api/auth/register",
    {
      config: { rateLimit: rateLimitConfig.login },
      schema: { tags: ["Auth"], summary: "Register a new organization and its owner" },
    },
    asyncHandler(registerController),
  );

  fastify.get(
    "/api/auth/me",
    {
      preHandler: [authenticate, anyUser],
      schema: { tags: ["Auth"], summary: "Current user and organization" },
    },
    asyncHandler(meController),
  );
}
