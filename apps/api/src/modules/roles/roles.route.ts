import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  createRoleController,
  deleteRoleController,
  getRoleController,
  listPermissionsController,
  listRolesController,
  updateRoleController,
} from "./roles.controller";

const view = [authenticate, requirePermission("roles.view")];
const manage = [authenticate, requirePermission("roles.manage")];

/** Roles + permission catalog API (RBAC). See specs/users-rbac-plan.md. */
export async function rolesRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    "/api/roles",
    { preHandler: view, schema: { tags: ["Roles"], summary: "List roles" } },
    asyncHandler(listRolesController),
  );
  fastify.get(
    "/api/roles/:id",
    { preHandler: view, schema: { tags: ["Roles"], summary: "Get a role" } },
    asyncHandler(getRoleController),
  );
  fastify.post(
    "/api/roles",
    { preHandler: manage, schema: { tags: ["Roles"], summary: "Create a role" } },
    asyncHandler(createRoleController),
  );
  fastify.patch(
    "/api/roles/:id",
    { preHandler: manage, schema: { tags: ["Roles"], summary: "Update a role" } },
    asyncHandler(updateRoleController),
  );
  fastify.delete(
    "/api/roles/:id",
    { preHandler: manage, schema: { tags: ["Roles"], summary: "Delete a role" } },
    asyncHandler(deleteRoleController),
  );
  fastify.get(
    "/api/permissions",
    { preHandler: view, schema: { tags: ["Roles"], summary: "Permission catalog" } },
    asyncHandler(listPermissionsController),
  );
}
