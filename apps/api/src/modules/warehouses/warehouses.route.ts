import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  listWarehousesController,
  getWarehouseController,
  createWarehouseController,
  updateWarehouseController,
  deleteWarehouseController,
} from "./warehouses.controller";

const BASE = "/api/warehouses";

export async function warehousesRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE,
    {
      preHandler: [authenticate, requirePermission("warehouses.view")],
      schema: { tags: ["Warehouses"], summary: "List warehouses" },
    },
    asyncHandler(listWarehousesController),
  );

  fastify.get(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("warehouses.view")],
      schema: { tags: ["Warehouses"], summary: "Get a warehouse" },
    },
    asyncHandler(getWarehouseController),
  );

  fastify.post(
    BASE,
    {
      preHandler: [authenticate, requirePermission("warehouses.create")],
      schema: { tags: ["Warehouses"], summary: "Create a warehouse" },
    },
    asyncHandler(createWarehouseController),
  );

  fastify.patch(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("warehouses.edit")],
      schema: { tags: ["Warehouses"], summary: "Update a warehouse" },
    },
    asyncHandler(updateWarehouseController),
  );

  fastify.delete(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("warehouses.delete")],
      schema: { tags: ["Warehouses"], summary: "Delete a warehouse (soft delete)" },
    },
    asyncHandler(deleteWarehouseController),
  );
}
