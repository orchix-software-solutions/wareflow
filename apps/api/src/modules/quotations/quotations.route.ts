import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  listQuotationsController,
  getQuotationController,
  createQuotationController,
  updateQuotationController,
  deleteQuotationController,
  markQuotationSentController,
  cancelQuotationController,
  duplicateQuotationController,
  sendQuotationEmailController,
  sendQuotationWhatsAppController,
  getQuotationPrintController,
  getQuotationPdfController,
} from "./quotations.controller";

const BASE = "/api/sales/quotations";

export async function quotationsRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE,
    {
      preHandler: [authenticate, requirePermission("quotations.view")],
      schema: { tags: ["Quotations"], summary: "List quotations (paginated)" },
    },
    asyncHandler(listQuotationsController),
  );

  fastify.post(
    BASE,
    {
      preHandler: [authenticate, requirePermission("quotations.create")],
      schema: { tags: ["Quotations"], summary: "Create a quotation" },
    },
    asyncHandler(createQuotationController),
  );

  fastify.get(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("quotations.view")],
      schema: { tags: ["Quotations"], summary: "Get a single quotation" },
    },
    asyncHandler(getQuotationController),
  );

  fastify.patch(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("quotations.edit")],
      schema: { tags: ["Quotations"], summary: "Update a draft quotation" },
    },
    asyncHandler(updateQuotationController),
  );

  fastify.delete(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("quotations.delete")],
      schema: { tags: ["Quotations"], summary: "Delete a draft quotation (soft delete)" },
    },
    asyncHandler(deleteQuotationController),
  );

  fastify.post(
    `${BASE}/:id/mark-sent`,
    {
      preHandler: [authenticate, requirePermission("quotations.edit")],
      schema: { tags: ["Quotations"], summary: "Mark a quotation as sent" },
    },
    asyncHandler(markQuotationSentController),
  );

  fastify.post(
    `${BASE}/:id/cancel`,
    {
      preHandler: [authenticate, requirePermission("quotations.edit")],
      schema: { tags: ["Quotations"], summary: "Cancel a quotation" },
    },
    asyncHandler(cancelQuotationController),
  );

  fastify.post(
    `${BASE}/:id/duplicate`,
    {
      preHandler: [authenticate, requirePermission("quotations.create")],
      schema: { tags: ["Quotations"], summary: "Duplicate a quotation as a new draft" },
    },
    asyncHandler(duplicateQuotationController),
  );

  fastify.post(
    `${BASE}/:id/send-email`,
    {
      preHandler: [authenticate, requirePermission("quotations.edit")],
      schema: { tags: ["Quotations"], summary: "Email a quotation (PDF attached)" },
    },
    asyncHandler(sendQuotationEmailController),
  );

  fastify.post(
    `${BASE}/:id/send-whatsapp`,
    {
      preHandler: [authenticate, requirePermission("quotations.edit")],
      schema: { tags: ["Quotations"], summary: "Send a quotation via WhatsApp" },
    },
    asyncHandler(sendQuotationWhatsAppController),
  );

  fastify.get(
    `${BASE}/:id/print`,
    {
      preHandler: [authenticate, requirePermission("quotations.view")],
      schema: { tags: ["Quotations"], summary: "Get print-friendly HTML for a quotation" },
    },
    asyncHandler(getQuotationPrintController),
  );

  fastify.get(
    `${BASE}/:id/pdf`,
    {
      preHandler: [authenticate, requirePermission("quotations.view")],
      schema: { tags: ["Quotations"], summary: "Download a quotation as PDF" },
    },
    asyncHandler(getQuotationPdfController),
  );
}
