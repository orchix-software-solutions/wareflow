import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  createUnitCategoryController,
  deleteUnitCategoryController,
  getUnitCategoryController,
  listUnitCategoriesController,
  updateUnitCategoryController,
} from "./unit-categories.controller";

const BASE_PATH = "/api/products/unit-categories";

export async function unitCategoriesRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE_PATH,
    {
      preHandler: [authenticate, requirePermission("products.view")],
      schema: {
        tags: ["Unit Categories"],
        summary: "List unit categories (paginated, searchable)",
      },
    },
    asyncHandler(listUnitCategoriesController),
  );

  fastify.get(
    `${BASE_PATH}/:id`,
    {
      preHandler: [authenticate, requirePermission("products.view")],
      schema: { tags: ["Unit Categories"], summary: "Get a single unit category" },
    },
    asyncHandler(getUnitCategoryController),
  );

  fastify.post(
    BASE_PATH,
    {
      preHandler: [authenticate, requirePermission("products.create")],
      schema: { tags: ["Unit Categories"], summary: "Create a unit category" },
    },
    asyncHandler(createUnitCategoryController),
  );

  fastify.patch(
    `${BASE_PATH}/:id`,
    {
      preHandler: [authenticate, requirePermission("products.edit")],
      schema: { tags: ["Unit Categories"], summary: "Update a unit category" },
    },
    asyncHandler(updateUnitCategoryController),
  );

  fastify.delete(
    `${BASE_PATH}/:id`,
    {
      preHandler: [authenticate, requirePermission("products.delete")],
      schema: { tags: ["Unit Categories"], summary: "Delete a unit category (soft delete)" },
    },
    asyncHandler(deleteUnitCategoryController),
  );
}
