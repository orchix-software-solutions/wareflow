import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { ApiResponse, BadRequestError, HTTP_STATUS, validateRequest } from "@/core";
import * as purchaseReturnsService from "./purchase-returns.service";
import {
  purchaseReturnIdParamSchema,
  createPurchaseReturnSchema,
  updatePurchaseReturnSchema,
  listPurchaseReturnsQuerySchema,
  type PurchaseReturnIdParam,
  type CreatePurchaseReturnInput,
  type UpdatePurchaseReturnInput,
  type ListPurchaseReturnsQuery,
} from "./purchase-returns.validator";

const returnableQuantityParamSchema = z.object({
  purchaseOrderItemId: z.string().uuid("Invalid purchase order item id"),
});
type ReturnableQuantityParam = z.infer<typeof returnableQuantityParamSchema>;

export async function listPurchaseReturnsController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listPurchaseReturnsQuerySchema });
  const query = request.query as ListPurchaseReturnsQuery;
  const { data, meta, summary } = await purchaseReturnsService.listPurchaseReturns(query);
  const paginated = ApiResponse.paginated(data, meta);
  reply.status(HTTP_STATUS.OK).send({ ...paginated, summary });
}

export async function getPurchaseReturnController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: purchaseReturnIdParamSchema });
  const { id } = request.params as PurchaseReturnIdParam;
  const ret = await purchaseReturnsService.getPurchaseReturn(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(ret));
}

export async function createPurchaseReturnController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createPurchaseReturnSchema });
  const body = request.body as CreatePurchaseReturnInput;
  const ret = await purchaseReturnsService.createPurchaseReturn(body, request.user?.sub);
  reply
    .status(HTTP_STATUS.CREATED)
    .send(ApiResponse.created(ret, "Purchase return created successfully"));
}

export async function updatePurchaseReturnController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, {
    params: purchaseReturnIdParamSchema,
    body: updatePurchaseReturnSchema,
  });
  const { id } = request.params as PurchaseReturnIdParam;
  const body = request.body as UpdatePurchaseReturnInput;
  const ret = await purchaseReturnsService.updatePurchaseReturn(id, body);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(ret, "Purchase return updated successfully"));
}

export async function deletePurchaseReturnController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: purchaseReturnIdParamSchema });
  const { id } = request.params as PurchaseReturnIdParam;
  await purchaseReturnsService.deletePurchaseReturn(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Purchase return deleted successfully"));
}

export async function completePurchaseReturnController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: purchaseReturnIdParamSchema });
  const { id } = request.params as PurchaseReturnIdParam;
  const ret = await purchaseReturnsService.completePurchaseReturn(id, request.user?.sub);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(ret, "Purchase return completed successfully"));
}

export async function cancelPurchaseReturnController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: purchaseReturnIdParamSchema });
  const { id } = request.params as PurchaseReturnIdParam;
  const ret = await purchaseReturnsService.cancelPurchaseReturn(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(ret, "Purchase return cancelled successfully"));
}

export async function getPurchaseReturnPdfController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: purchaseReturnIdParamSchema });
  const { id } = request.params as PurchaseReturnIdParam;
  const { buffer, filename } = await purchaseReturnsService.generatePurchaseReturnPdf(id);
  reply
    .status(HTTP_STATUS.OK)
    .header("Content-Type", "application/pdf")
    .header("Content-Disposition", `attachment; filename="${filename}"`)
    .send(buffer);
}

export async function getPurchaseReturnPrintHtmlController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: purchaseReturnIdParamSchema });
  const { id } = request.params as PurchaseReturnIdParam;
  const html = await purchaseReturnsService.generatePurchaseReturnPrintHtml(id);
  reply.status(HTTP_STATUS.OK).header("Content-Type", "text/html").send(html);
}

export async function getReturnableQuantityController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: returnableQuantityParamSchema });
  const { purchaseOrderItemId } = request.params as ReturnableQuantityParam;
  const result = await purchaseReturnsService.getReturnableQuantity(purchaseOrderItemId);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result));
}

export async function uploadPurchaseReturnAttachmentController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: purchaseReturnIdParamSchema });
  const { id } = request.params as PurchaseReturnIdParam;

  const part = await request.file();
  if (!part || part.fieldname !== "attachment") {
    throw new BadRequestError('An "attachment" file is required.');
  }
  const buffer = await part.toBuffer();

  const ret = await purchaseReturnsService.uploadPurchaseReturnAttachment(id, {
    buffer,
    mimetype: part.mimetype,
    filename: part.filename,
  });
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(ret, "Attachment uploaded successfully"));
}
