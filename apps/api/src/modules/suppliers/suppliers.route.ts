import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  listSuppliersController,
  getSupplierController,
  createSupplierController,
  updateSupplierController,
  deleteSupplierController,
  addDocumentController,
  removeDocumentController,
} from "./suppliers.controller";

const BASE = "/api/purchases/suppliers";

export async function suppliersRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE,
    {
      preHandler: [authenticate, requirePermission("suppliers.view")],
      schema: { tags: ["Suppliers"], summary: "List suppliers (paginated)" },
    },
    asyncHandler(listSuppliersController),
  );

  fastify.get(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("suppliers.view")],
      schema: { tags: ["Suppliers"], summary: "Get a single supplier" },
    },
    asyncHandler(getSupplierController),
  );

  fastify.post(
    BASE,
    {
      preHandler: [authenticate, requirePermission("suppliers.create")],
      schema: { tags: ["Suppliers"], summary: "Create a supplier" },
    },
    asyncHandler(createSupplierController),
  );

  fastify.patch(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("suppliers.edit")],
      schema: { tags: ["Suppliers"], summary: "Update a supplier" },
    },
    asyncHandler(updateSupplierController),
  );

  fastify.delete(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("suppliers.delete")],
      schema: { tags: ["Suppliers"], summary: "Delete a supplier (soft delete)" },
    },
    asyncHandler(deleteSupplierController),
  );

  fastify.post(
    `${BASE}/:id/documents`,
    {
      preHandler: [authenticate, requirePermission("suppliers.edit")],
      schema: { tags: ["Suppliers"], summary: "Upload a document for a supplier" },
    },
    asyncHandler(addDocumentController),
  );

  fastify.delete(
    `${BASE}/:id/documents/:documentId`,
    {
      preHandler: [authenticate, requirePermission("suppliers.edit")],
      schema: { tags: ["Suppliers"], summary: "Delete a supplier document" },
    },
    asyncHandler(removeDocumentController),
  );
}
