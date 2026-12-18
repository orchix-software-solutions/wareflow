import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  listIdConfigurationsController,
  getIdConfigurationController,
  updateIdConfigurationController,
} from "./id-configurations.controller";

const BASE = "/api/settings/id-configurations";

export async function idConfigurationsRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE,
    {
      preHandler: [authenticate, requirePermission("settings.view")],
      schema: { tags: ["ID Configuration"], summary: "List all module ID configurations" },
    },
    asyncHandler(listIdConfigurationsController),
  );
  fastify.get(
    `${BASE}/:module`,
    {
      preHandler: [authenticate, requirePermission("settings.view")],
      schema: { tags: ["ID Configuration"], summary: "Get ID configuration for a module" },
    },
    asyncHandler(getIdConfigurationController),
  );
  fastify.put(
    `${BASE}/:module`,
    {
      preHandler: [authenticate, requirePermission("settings.edit")],
      schema: { tags: ["ID Configuration"], summary: "Update ID configuration for a module" },
    },
    asyncHandler(updateIdConfigurationController),
  );
}
