import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  listProductsController,
  getProductController,
  createProductController,
  updateProductController,
  deleteProductController,
} from "./products.controller";
import {
  getSuppliersController,
  saveSuppliersController,
  getAttachmentsController,
  addAttachmentController,
  deleteAttachmentController,
  saveSpecificationsController,
} from "./product-sub-resources.controller";

const BASE = "/api/products";

export async function productsRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE,
    {
      preHandler: [authenticate, requirePermission("products.view")],
      schema: { tags: ["Products"], summary: "List products" },
    },
    asyncHandler(listProductsController),
  );

  fastify.get(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("products.view")],
      schema: { tags: ["Products"], summary: "Get a product" },
    },
    asyncHandler(getProductController),
  );

  fastify.post(
    BASE,
    {
      preHandler: [authenticate, requirePermission("products.create")],
      schema: { tags: ["Products"], summary: "Create a product" },
    },
    asyncHandler(createProductController),
  );

  fastify.patch(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("products.edit")],
      schema: { tags: ["Products"], summary: "Update a product" },
    },
    asyncHandler(updateProductController),
  );

  fastify.delete(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("products.delete")],
      schema: { tags: ["Products"], summary: "Delete a product (soft delete)" },
    },
    asyncHandler(deleteProductController),
  );

  // Sub-resource: Suppliers
  fastify.get(
    `${BASE}/:id/suppliers`,
    {
      preHandler: [authenticate, requirePermission("products.view")],
      schema: { tags: ["Products"], summary: "Get product suppliers" },
    },
    asyncHandler(getSuppliersController),
  );
  fastify.put(
    `${BASE}/:id/suppliers`,
    {
      preHandler: [authenticate, requirePermission("products.edit")],
      schema: { tags: ["Products"], summary: "Replace product suppliers" },
    },
    asyncHandler(saveSuppliersController),
  );

  // Sub-resource: Attachments
  fastify.get(
    `${BASE}/:id/attachments`,
    {
      preHandler: [authenticate, requirePermission("products.view")],
      schema: { tags: ["Products"], summary: "Get product attachments" },
    },
    asyncHandler(getAttachmentsController),
  );
  fastify.post(
    `${BASE}/:id/attachments`,
    {
      preHandler: [authenticate, requirePermission("products.edit")],
      schema: { tags: ["Products"], summary: "Upload a product attachment" },
    },
    asyncHandler(addAttachmentController),
  );
  fastify.delete(
    `${BASE}/:id/attachments/:attachmentId`,
    {
      preHandler: [authenticate, requirePermission("products.edit")],
      schema: { tags: ["Products"], summary: "Delete a product attachment" },
    },
    asyncHandler(deleteAttachmentController),
  );

  // Sub-resource: Specifications
  fastify.put(
    `${BASE}/:id/specifications`,
    {
      preHandler: [authenticate, requirePermission("products.edit")],
      schema: { tags: ["Products"], summary: "Save product specifications" },
    },
    asyncHandler(saveSpecificationsController),
  );
}
