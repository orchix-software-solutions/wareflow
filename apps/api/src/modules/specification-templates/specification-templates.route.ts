import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  createSpecificationTemplateController,
  deleteSpecificationTemplateController,
  getSpecificationTemplateController,
  importSpecificationFieldsController,
  listSpecificationTemplatesController,
  updateSpecificationTemplateController,
} from "./specification-templates.controller";

const BASE_PATH = "/api/products/specification-templates";
const TAGS = ["Specification Templates"];

export async function specificationTemplatesRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE_PATH,
    {
      preHandler: [authenticate, requirePermission("products.view")],
      schema: { tags: TAGS, summary: "List specification templates (paginated, searchable)" },
    },
    asyncHandler(listSpecificationTemplatesController),
  );

  fastify.get(
    `${BASE_PATH}/:id`,
    {
      preHandler: [authenticate, requirePermission("products.view")],
      schema: { tags: TAGS, summary: "Get a single specification template with its fields" },
    },
    asyncHandler(getSpecificationTemplateController),
  );

  fastify.post(
    BASE_PATH,
    {
      preHandler: [authenticate, requirePermission("products.create")],
      schema: { tags: TAGS, summary: "Create a specification template" },
    },
    asyncHandler(createSpecificationTemplateController),
  );

  fastify.patch(
    `${BASE_PATH}/:id`,
    {
      preHandler: [authenticate, requirePermission("products.edit")],
      schema: { tags: TAGS, summary: "Update a specification template" },
    },
    asyncHandler(updateSpecificationTemplateController),
  );

  fastify.post(
    `${BASE_PATH}/:id/fields/import`,
    {
      preHandler: [authenticate, requirePermission("products.edit")],
      schema: { tags: TAGS, summary: "Import specification fields (bulk, partial)" },
    },
    asyncHandler(importSpecificationFieldsController),
  );

  fastify.delete(
    `${BASE_PATH}/:id`,
    {
      preHandler: [authenticate, requirePermission("products.delete")],
      schema: { tags: TAGS, summary: "Delete a specification template (soft delete)" },
    },
    asyncHandler(deleteSpecificationTemplateController),
  );
}
