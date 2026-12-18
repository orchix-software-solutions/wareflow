import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import {
  listGoodsReceiptsSchema,
  createGoodsReceiptSchema,
  updateGoodsReceiptSchema,
  confirmGoodsReceiptSchema,
  type ListGoodsReceiptsParams,
  type CreateGoodsReceiptPayload,
  type UpdateGoodsReceiptPayload,
  type ConfirmGoodsReceiptPayload,
} from "./goods-received.validator";
import * as goodsReceivedService from "./goods-received.service";

export async function listGoodsReceiptsController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listGoodsReceiptsSchema });
  const query = request.query as ListGoodsReceiptsParams;
  const { data, meta } = await goodsReceivedService.listGoodsReceiptsService(query);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.paginated(data, meta));
}

export async function getGoodsReceiptController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const { id } = request.params as { id: string };
  const gr = await goodsReceivedService.getGoodsReceiptService(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(gr));
}

export async function createGoodsReceiptController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createGoodsReceiptSchema });
  const body = request.body as CreateGoodsReceiptPayload;
  const gr = await goodsReceivedService.createGoodsReceiptService(body, request.user?.sub ?? "");
  reply
    .status(HTTP_STATUS.CREATED)
    .send(ApiResponse.created(gr, "Goods receipt created successfully"));
}

export async function updateGoodsReceiptController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: updateGoodsReceiptSchema });
  const { id } = request.params as { id: string };
  const body = request.body as UpdateGoodsReceiptPayload;
  const gr = await goodsReceivedService.updateGoodsReceiptService(id, body);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(gr, "Goods receipt updated successfully"));
}

export async function confirmGoodsReceiptController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: confirmGoodsReceiptSchema });
  const { id } = request.params as { id: string };
  const { overrideQcFlags } = request.body as ConfirmGoodsReceiptPayload;
  const gr = await goodsReceivedService.confirmGoodsReceiptService(
    id,
    request.user?.sub ?? null,
    overrideQcFlags ?? false,
  );
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(gr, "Goods receipt confirmed successfully"));
}

export async function deleteGoodsReceiptController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const { id } = request.params as { id: string };
  await goodsReceivedService.deleteGoodsReceiptService(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Goods receipt deleted successfully"));
}

export async function printGoodsReceiptController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const { id } = request.params as { id: string };
  const html = await goodsReceivedService.buildGoodsReceiptDocumentHtml(id);
  reply.status(HTTP_STATUS.OK).header("Content-Type", "text/html").send(html);
}

export async function downloadGoodsReceiptPdfController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const { id } = request.params as { id: string };
  const buffer = await goodsReceivedService.getGoodsReceiptPdfService(id);
  reply
    .status(HTTP_STATUS.OK)
    .header("Content-Type", "application/pdf")
    .header("Content-Disposition", `attachment; filename="goods-receipt-${id}.pdf"`)
    .send(buffer);
}
