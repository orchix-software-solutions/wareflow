import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  listSalesOrdersController,
  getSalesOrderController,
  getSalesOrderSummaryController,
  createSalesOrderController,
  updateSalesOrderController,
  deleteSalesOrderController,
  confirmSalesOrderController,
  deliverSalesOrderController,
  cancelSalesOrderController,
  duplicateSalesOrderController,
  getSalesOrderPdfController,
  getSalesOrderPrintHtmlController,
  sendSalesOrderEmailController,
  sendSalesOrderWhatsAppController,
} from "./sales-orders.controller";

const BASE = "/api/sales/orders";

export async function salesOrdersRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE,
    {
      preHandler: [authenticate, requirePermission("sales_orders.view")],
      schema: { tags: ["Sales Orders"], summary: "List sales orders (paginated)" },
    },
    asyncHandler(listSalesOrdersController),
  );

  fastify.get(
    `${BASE}/summary`,
    {
      preHandler: [authenticate, requirePermission("sales_orders.view")],
      schema: { tags: ["Sales Orders"], summary: "Get sales order dashboard summary" },
    },
    asyncHandler(getSalesOrderSummaryController),
  );

  fastify.post(
    BASE,
    {
      preHandler: [authenticate, requirePermission("sales_orders.create")],
      schema: { tags: ["Sales Orders"], summary: "Create a sales order" },
    },
    asyncHandler(createSalesOrderController),
  );

  fastify.get(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("sales_orders.view")],
      schema: { tags: ["Sales Orders"], summary: "Get a single sales order" },
    },
    asyncHandler(getSalesOrderController),
  );

  fastify.put(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("sales_orders.edit")],
      schema: { tags: ["Sales Orders"], summary: "Update a sales order (draft only)" },
    },
    asyncHandler(updateSalesOrderController),
  );

  fastify.delete(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("sales_orders.delete")],
      schema: { tags: ["Sales Orders"], summary: "Delete a sales order (draft only, soft delete)" },
    },
    asyncHandler(deleteSalesOrderController),
  );

  fastify.post(
    `${BASE}/:id/confirm`,
    {
      preHandler: [authenticate, requirePermission("sales_orders.edit")],
      schema: { tags: ["Sales Orders"], summary: "Confirm a sales order (draft → confirmed)" },
    },
    asyncHandler(confirmSalesOrderController),
  );

  fastify.post(
    `${BASE}/:id/deliver`,
    {
      preHandler: [authenticate, requirePermission("sales_orders.deliver")],
      schema: {
        tags: ["Sales Orders"],
        summary: "Deliver goods (all outstanding, or given quantities per line)",
      },
    },
    asyncHandler(deliverSalesOrderController),
  );

  fastify.post(
    `${BASE}/:id/cancel`,
    {
      preHandler: [authenticate, requirePermission("sales_orders.edit")],
      schema: { tags: ["Sales Orders"], summary: "Cancel a sales order" },
    },
    asyncHandler(cancelSalesOrderController),
  );

  fastify.post(
    `${BASE}/:id/duplicate`,
    {
      preHandler: [authenticate, requirePermission("sales_orders.create")],
      schema: { tags: ["Sales Orders"], summary: "Duplicate a sales order as a new draft" },
    },
    asyncHandler(duplicateSalesOrderController),
  );

  fastify.get(
    `${BASE}/:id/print`,
    {
      preHandler: [authenticate, requirePermission("sales_orders.view")],
      schema: { tags: ["Sales Orders"], summary: "Get print-friendly HTML for a sales order" },
    },
    asyncHandler(getSalesOrderPrintHtmlController),
  );

  fastify.get(
    `${BASE}/:id/pdf`,
    {
      preHandler: [authenticate, requirePermission("sales_orders.view")],
      schema: { tags: ["Sales Orders"], summary: "Download a sales order as PDF" },
    },
    asyncHandler(getSalesOrderPdfController),
  );

  fastify.post(
    `${BASE}/:id/send-email`,
    {
      preHandler: [authenticate, requirePermission("sales_orders.edit")],
      schema: { tags: ["Sales Orders"], summary: "Email a sales order (PDF attached)" },
    },
    asyncHandler(sendSalesOrderEmailController),
  );

  fastify.post(
    `${BASE}/:id/send-whatsapp`,
    {
      preHandler: [authenticate, requirePermission("sales_orders.edit")],
      schema: { tags: ["Sales Orders"], summary: "Send a sales order via WhatsApp" },
    },
    asyncHandler(sendSalesOrderWhatsAppController),
  );
}
