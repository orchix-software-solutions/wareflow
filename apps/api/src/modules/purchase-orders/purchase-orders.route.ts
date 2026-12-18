import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  listPurchaseOrdersController,
  getPurchaseOrderController,
  createPurchaseOrderController,
  updatePurchaseOrderController,
  deletePurchaseOrderController,
  getPurchaseOrderPdfController,
  getPurchaseOrderPrintHtmlController,
  sendPurchaseOrderEmailController,
  sendPurchaseOrderWhatsAppController,
} from "./purchase-orders.controller";

const BASE = "/api/purchases/purchase-orders";

export async function purchaseOrdersRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE,
    {
      preHandler: [authenticate, requirePermission("purchase_orders.view")],
      schema: { tags: ["Purchase Orders"], summary: "List purchase orders (paginated)" },
    },
    asyncHandler(listPurchaseOrdersController),
  );

  fastify.get(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("purchase_orders.view")],
      schema: { tags: ["Purchase Orders"], summary: "Get a single purchase order" },
    },
    asyncHandler(getPurchaseOrderController),
  );

  fastify.post(
    BASE,
    {
      preHandler: [authenticate, requirePermission("purchase_orders.create")],
      schema: { tags: ["Purchase Orders"], summary: "Create a purchase order" },
    },
    asyncHandler(createPurchaseOrderController),
  );

  fastify.put(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("purchase_orders.edit")],
      schema: { tags: ["Purchase Orders"], summary: "Update a purchase order" },
    },
    asyncHandler(updatePurchaseOrderController),
  );

  fastify.delete(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("purchase_orders.delete")],
      schema: { tags: ["Purchase Orders"], summary: "Delete a purchase order (soft delete)" },
    },
    asyncHandler(deletePurchaseOrderController),
  );

  fastify.get(
    `${BASE}/:id/pdf`,
    {
      preHandler: [authenticate, requirePermission("purchase_orders.view")],
      schema: { tags: ["Purchase Orders"], summary: "Download a purchase order as PDF" },
    },
    asyncHandler(getPurchaseOrderPdfController),
  );

  fastify.get(
    `${BASE}/:id/print`,
    {
      preHandler: [authenticate, requirePermission("purchase_orders.view")],
      schema: {
        tags: ["Purchase Orders"],
        summary: "Get print-friendly HTML for a purchase order",
      },
    },
    asyncHandler(getPurchaseOrderPrintHtmlController),
  );

  fastify.post(
    `${BASE}/:id/send-email`,
    {
      preHandler: [authenticate, requirePermission("purchase_orders.edit")],
      schema: { tags: ["Purchase Orders"], summary: "Email a purchase order (PDF attached)" },
    },
    asyncHandler(sendPurchaseOrderEmailController),
  );

  fastify.post(
    `${BASE}/:id/send-whatsapp`,
    {
      preHandler: [authenticate, requirePermission("purchase_orders.edit")],
      schema: { tags: ["Purchase Orders"], summary: "Send a purchase order via WhatsApp" },
    },
    asyncHandler(sendPurchaseOrderWhatsAppController),
  );
}
