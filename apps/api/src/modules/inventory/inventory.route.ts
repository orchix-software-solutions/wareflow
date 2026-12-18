import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  listStockOverviewController,
  getProductStockDetailController,
  scanProductController,
  scanAdjustController,
} from "./inventory.controller";

const BASE = "/api/inventory/stock-overview";

export async function inventoryRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE,
    {
      preHandler: [authenticate, requirePermission("inventory.view")],
      schema: { tags: ["Inventory"], summary: "List stock overview" },
    },
    asyncHandler(listStockOverviewController),
  );

  fastify.get(
    `${BASE}/:productId`,
    {
      preHandler: [authenticate, requirePermission("inventory.view")],
      schema: { tags: ["Inventory"], summary: "Get product stock detail" },
    },
    asyncHandler(getProductStockDetailController),
  );

  fastify.get(
    "/api/inventory/scan/:code",
    {
      preHandler: [authenticate, requirePermission("inventory.view")],
      schema: { tags: ["Inventory"], summary: "Look up a product by exact barcode or SKU" },
    },
    asyncHandler(scanProductController),
  );

  fastify.post(
    "/api/inventory/scan/adjust",
    {
      preHandler: [authenticate, requirePermission("inventory.adjust")],
      schema: { tags: ["Inventory"], summary: "Adjust stock from a handheld scan" },
    },
    asyncHandler(scanAdjustController),
  );
}
