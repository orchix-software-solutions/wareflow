import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  listBomsController,
  getBomController,
  createBomController,
  updateBomController,
  deleteBomController,
} from "./bom.controller";

const BASE = "/api/bom";

export async function bomRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE,
    {
      preHandler: [authenticate, requirePermission("bom.view")],
      schema: { tags: ["BOM"], summary: "List BOMs" },
    },
    asyncHandler(listBomsController),
  );

  fastify.get(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("bom.view")],
      schema: { tags: ["BOM"], summary: "Get a BOM" },
    },
    asyncHandler(getBomController),
  );

  fastify.post(
    BASE,
    {
      preHandler: [authenticate, requirePermission("bom.create")],
      schema: { tags: ["BOM"], summary: "Create a BOM" },
    },
    asyncHandler(createBomController),
  );

  fastify.patch(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("bom.edit")],
      schema: { tags: ["BOM"], summary: "Update a BOM" },
    },
    asyncHandler(updateBomController),
  );

  fastify.delete(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("bom.delete")],
      schema: { tags: ["BOM"], summary: "Delete a BOM (soft delete)" },
    },
    asyncHandler(deleteBomController),
  );
}
