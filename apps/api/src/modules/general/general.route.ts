import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  getGeneralSettingsController,
  updateGeneralSettingsController,
} from "./general.controller";

export async function generalRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    "/api/settings/general",
    { schema: { tags: ["Settings"], summary: "Get general settings" } },
    asyncHandler(getGeneralSettingsController),
  );

  fastify.put(
    "/api/settings/general",
    {
      preHandler: [authenticate, requirePermission("settings.edit")],
      schema: { tags: ["Settings"], summary: "Update general settings" },
    },
    asyncHandler(updateGeneralSettingsController),
  );
}
