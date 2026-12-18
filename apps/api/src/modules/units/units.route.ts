import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  createUnitController,
  deleteUnitController,
  getUnitController,
  listUnitsController,
  updateUnitController,
  convertUnitController,
} from "./units.controller";

const BASE_PATH = "/api/products/units";

export async function unitsRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE_PATH,
    {
      preHandler: [authenticate, requirePermission("products.view")],
      schema: { tags: ["Units"], summary: "List units (paginated, searchable)" },
    },
    asyncHandler(listUnitsController),
  );

  fastify.post(
    `${BASE_PATH}/convert`,
    {
      preHandler: [authenticate, requirePermission("products.view")],
      schema: {
        tags: ["Units"],
        summary: "Convert a quantity between two units of the same category",
      },
    },
    asyncHandler(convertUnitController),
  );

  fastify.get(
    `${BASE_PATH}/:id`,
    {
      preHandler: [authenticate, requirePermission("products.view")],
      schema: { tags: ["Units"], summary: "Get a single unit" },
    },
    asyncHandler(getUnitController),
  );

  fastify.post(
    BASE_PATH,
    {
      preHandler: [authenticate, requirePermission("products.create")],
      schema: { tags: ["Units"], summary: "Create a unit" },
    },
    asyncHandler(createUnitController),
  );

  fastify.patch(
    `${BASE_PATH}/:id`,
    {
      preHandler: [authenticate, requirePermission("products.edit")],
      schema: { tags: ["Units"], summary: "Update a unit" },
    },
    asyncHandler(updateUnitController),
  );

  fastify.delete(
    `${BASE_PATH}/:id`,
    {
      preHandler: [authenticate, requirePermission("products.delete")],
      schema: { tags: ["Units"], summary: "Delete a unit (soft delete)" },
    },
    asyncHandler(deleteUnitController),
  );
}
