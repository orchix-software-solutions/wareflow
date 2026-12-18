import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  createProductTypeController,
  deleteProductTypeController,
  getProductTypeController,
  listProductTypesController,
  updateProductTypeController,
} from "./product-types.controller";

const BASE_PATH = "/api/products/product-types";

export async function productTypesRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE_PATH,
    {
      preHandler: [authenticate, requirePermission("products.view")],
      schema: { tags: ["Product Types"], summary: "List product types (paginated, searchable)" },
    },
    asyncHandler(listProductTypesController),
  );

  fastify.get(
    `${BASE_PATH}/:id`,
    {
      preHandler: [authenticate, requirePermission("products.view")],
      schema: { tags: ["Product Types"], summary: "Get a single product type" },
    },
    asyncHandler(getProductTypeController),
  );

  fastify.post(
    BASE_PATH,
    {
      preHandler: [authenticate, requirePermission("products.create")],
      schema: { tags: ["Product Types"], summary: "Create a product type" },
    },
    asyncHandler(createProductTypeController),
  );

  fastify.patch(
    `${BASE_PATH}/:id`,
    {
      preHandler: [authenticate, requirePermission("products.edit")],
      schema: { tags: ["Product Types"], summary: "Update a product type" },
    },
    asyncHandler(updateProductTypeController),
  );

  fastify.delete(
    `${BASE_PATH}/:id`,
    {
      preHandler: [authenticate, requirePermission("products.delete")],
      schema: { tags: ["Product Types"], summary: "Delete a product type (soft delete)" },
    },
    asyncHandler(deleteProductTypeController),
  );
}
