import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  createUserController,
  getUserController,
  listUsersController,
  resetPasswordController,
  updateUserController,
} from "./users.controller";

const view = [authenticate, requirePermission("users.view")];
const manage = [authenticate, requirePermission("users.manage")];

/** Users API (RBAC). See specs/users-rbac-plan.md. */
export async function usersRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    "/api/users",
    { preHandler: view, schema: { tags: ["Users"], summary: "List users (paginated)" } },
    asyncHandler(listUsersController),
  );
  fastify.get(
    "/api/users/:id",
    { preHandler: view, schema: { tags: ["Users"], summary: "Get a user" } },
    asyncHandler(getUserController),
  );
  fastify.post(
    "/api/users",
    { preHandler: manage, schema: { tags: ["Users"], summary: "Create a user" } },
    asyncHandler(createUserController),
  );
  fastify.patch(
    "/api/users/:id",
    { preHandler: manage, schema: { tags: ["Users"], summary: "Update a user" } },
    asyncHandler(updateUserController),
  );
  fastify.post(
    "/api/users/:id/reset-password",
    { preHandler: manage, schema: { tags: ["Users"], summary: "Reset a user's password" } },
    asyncHandler(resetPasswordController),
  );
}
