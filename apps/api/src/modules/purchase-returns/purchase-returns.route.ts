import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  listPurchaseReturnsController,
  getPurchaseReturnController,
  createPurchaseReturnController,
  updatePurchaseReturnController,
  deletePurchaseReturnController,
  completePurchaseReturnController,
  cancelPurchaseReturnController,
  getPurchaseReturnPdfController,
  getPurchaseReturnPrintHtmlController,
  getReturnableQuantityController,
  uploadPurchaseReturnAttachmentController,
} from "./purchase-returns.controller";

const BASE = "/api/purchases/returns";

export async function purchaseReturnsRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE,
    {
      preHandler: [authenticate, requirePermission("purchase_returns.view")],
      schema: { tags: ["Purchase Returns"], summary: "List purchase returns (paginated)" },
    },
    asyncHandler(listPurchaseReturnsController),
  );

  fastify.get(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("purchase_returns.view")],
      schema: { tags: ["Purchase Returns"], summary: "Get a single purchase return" },
    },
    asyncHandler(getPurchaseReturnController),
  );

  fastify.get(
    `${BASE}/returnable-quantity/:purchaseOrderItemId`,
    {
      preHandler: [authenticate, requirePermission("purchase_returns.view")],
      schema: {
        tags: ["Purchase Returns"],
        summary: "Get the remaining returnable quantity for a purchase order item",
      },
    },
    asyncHandler(getReturnableQuantityController),
  );

  fastify.post(
    BASE,
    {
      preHandler: [authenticate, requirePermission("purchase_returns.create")],
      schema: { tags: ["Purchase Returns"], summary: "Create a purchase return (draft)" },
    },
    asyncHandler(createPurchaseReturnController),
  );

  fastify.put(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("purchase_returns.edit")],
      schema: { tags: ["Purchase Returns"], summary: "Update a draft purchase return" },
    },
    asyncHandler(updatePurchaseReturnController),
  );

  fastify.delete(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("purchase_returns.delete")],
      schema: { tags: ["Purchase Returns"], summary: "Delete a draft purchase return" },
    },
    asyncHandler(deletePurchaseReturnController),
  );

  fastify.post(
    `${BASE}/:id/complete`,
    {
      preHandler: [authenticate, requirePermission("purchase_returns.edit")],
      schema: { tags: ["Purchase Returns"], summary: "Complete a draft purchase return" },
    },
    asyncHandler(completePurchaseReturnController),
  );

  fastify.post(
    `${BASE}/:id/cancel`,
    {
      preHandler: [authenticate, requirePermission("purchase_returns.edit")],
      schema: { tags: ["Purchase Returns"], summary: "Cancel a purchase return" },
    },
    asyncHandler(cancelPurchaseReturnController),
  );

  fastify.get(
    `${BASE}/:id/pdf`,
    {
      preHandler: [authenticate, requirePermission("purchase_returns.view")],
      schema: { tags: ["Purchase Returns"], summary: "Download a purchase return as PDF" },
    },
    asyncHandler(getPurchaseReturnPdfController),
  );

  fastify.get(
    `${BASE}/:id/print`,
    {
      preHandler: [authenticate, requirePermission("purchase_returns.view")],
      schema: {
        tags: ["Purchase Returns"],
        summary: "Get print-friendly HTML for a purchase return",
      },
    },
    asyncHandler(getPurchaseReturnPrintHtmlController),
  );

  fastify.post(
    `${BASE}/:id/attachment`,
    {
      preHandler: [authenticate, requirePermission("purchase_returns.edit")],
      schema: { tags: ["Purchase Returns"], summary: "Upload an attachment for a purchase return" },
    },
    asyncHandler(uploadPurchaseReturnAttachmentController),
  );
}
