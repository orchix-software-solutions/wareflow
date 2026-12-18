import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import { getDashboardOverviewController } from "./dashboard.controller";
import { getInboxController } from "./inbox";

export async function dashboardRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    "/api/dashboard/overview",
    {
      preHandler: [authenticate, requirePermission("dashboard.view")],
      schema: { tags: ["Dashboard"], summary: "Aggregated metrics for the dashboard home page" },
    },
    asyncHandler(getDashboardOverviewController),
  );

  fastify.get(
    "/api/dashboard/inbox",
    {
      preHandler: [authenticate, requirePermission("dashboard.view")],
      schema: { tags: ["Dashboard"], summary: "Items that need attention (stock, late orders)" },
    },
    asyncHandler(getInboxController),
  );
}
