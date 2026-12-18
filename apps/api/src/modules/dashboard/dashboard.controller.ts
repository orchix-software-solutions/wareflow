import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import { getDashboardOverview } from "./dashboard.service";
import { dashboardQuerySchema, type DashboardQuery } from "./dashboard.validator";

export async function getDashboardOverviewController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: dashboardQuerySchema });
  const overview = await getDashboardOverview(request.query as DashboardQuery);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(overview));
}
