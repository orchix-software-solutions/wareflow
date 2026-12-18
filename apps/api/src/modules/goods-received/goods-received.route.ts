import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  listGoodsReceiptsController,
  getGoodsReceiptController,
  createGoodsReceiptController,
  updateGoodsReceiptController,
  confirmGoodsReceiptController,
  deleteGoodsReceiptController,
  printGoodsReceiptController,
  downloadGoodsReceiptPdfController,
} from "./goods-received.controller";

const BASE = "/api/purchases/goods-receipts";

export async function goodsReceivedRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE,
    {
      preHandler: [authenticate, requirePermission("goods_received.view")],
      schema: { tags: ["Goods Receipts"], summary: "List goods receipts (paginated)" },
    },
    asyncHandler(listGoodsReceiptsController),
  );

  fastify.post(
    BASE,
    {
      preHandler: [authenticate, requirePermission("goods_received.create")],
      schema: { tags: ["Goods Receipts"], summary: "Create a goods receipt" },
    },
    asyncHandler(createGoodsReceiptController),
  );

  fastify.get(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("goods_received.view")],
      schema: { tags: ["Goods Receipts"], summary: "Get a single goods receipt" },
    },
    asyncHandler(getGoodsReceiptController),
  );

  fastify.patch(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("goods_received.edit")],
      schema: { tags: ["Goods Receipts"], summary: "Update a goods receipt" },
    },
    asyncHandler(updateGoodsReceiptController),
  );

  fastify.post(
    `${BASE}/:id/confirm`,
    {
      preHandler: [authenticate, requirePermission("goods_received.edit")],
      schema: { tags: ["Goods Receipts"], summary: "Confirm a goods receipt (updates inventory)" },
    },
    asyncHandler(confirmGoodsReceiptController),
  );

  fastify.delete(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("goods_received.delete")],
      schema: { tags: ["Goods Receipts"], summary: "Delete a draft goods receipt" },
    },
    asyncHandler(deleteGoodsReceiptController),
  );

  fastify.get(
    `${BASE}/:id/print`,
    {
      preHandler: [authenticate, requirePermission("goods_received.view")],
      schema: { tags: ["Goods Receipts"], summary: "Get print-friendly HTML for a goods receipt" },
    },
    asyncHandler(printGoodsReceiptController),
  );

  fastify.get(
    `${BASE}/:id/pdf`,
    {
      preHandler: [authenticate, requirePermission("goods_received.view")],
      schema: { tags: ["Goods Receipts"], summary: "Download a goods receipt as PDF" },
    },
    asyncHandler(downloadGoodsReceiptPdfController),
  );
}
