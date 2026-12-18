import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  listStockMovementsController,
  getStockMovementController,
} from "./stock-movements.controller";

const BASE = "/api/inventory/stock-movements";

export async function stockMovementsRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE,
    {
      preHandler: [authenticate, requirePermission("inventory.view")],
      schema: { tags: ["Stock Movements"], summary: "List stock movements" },
    },
    asyncHandler(listStockMovementsController),
  );

  fastify.get(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("inventory.view")],
      schema: { tags: ["Stock Movements"], summary: "Get stock movement detail" },
    },
    asyncHandler(getStockMovementController),
  );
}
