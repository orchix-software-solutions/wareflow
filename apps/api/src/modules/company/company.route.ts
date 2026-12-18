import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  getCompanySettingsController,
  updateCompanySettingsController,
} from "./company.controller";

export async function companyRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    "/api/settings/company",
    // Address, tax id and contacts: never served to anonymous callers.
    {
      preHandler: [authenticate, requirePermission("settings.view")],
      schema: { tags: ["Settings"], summary: "Get company settings" },
    },
    asyncHandler(getCompanySettingsController),
  );

  fastify.put(
    "/api/settings/company",
    {
      preHandler: [authenticate, requirePermission("settings.edit")],
      schema: { tags: ["Settings"], summary: "Update company settings and logo" },
    },
    asyncHandler(updateCompanySettingsController),
  );
}
