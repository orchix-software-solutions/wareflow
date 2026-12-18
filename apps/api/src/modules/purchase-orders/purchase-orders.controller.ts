import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as purchaseOrdersService from "./purchase-orders.service";
import {
  purchaseOrderIdParamSchema,
  createPurchaseOrderSchema,
  updatePurchaseOrderSchema,
  listPurchaseOrdersQuerySchema,
  sendPurchaseOrderEmailSchema,
  sendPurchaseOrderWhatsAppSchema,
  type PurchaseOrderIdParam,
  type CreatePurchaseOrderInput,
  type UpdatePurchaseOrderInput,
  type ListPurchaseOrdersQuery,
  type SendPurchaseOrderEmailInput,
  type SendPurchaseOrderWhatsAppInput,
} from "./purchase-orders.validator";

export async function listPurchaseOrdersController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listPurchaseOrdersQuerySchema });
  const query = request.query as ListPurchaseOrdersQuery;
  const { data, meta } = await purchaseOrdersService.listPurchaseOrders(query);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.paginated(data, meta));
}

export async function getPurchaseOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: purchaseOrderIdParamSchema });
  const { id } = request.params as PurchaseOrderIdParam;
  const order = await purchaseOrdersService.getPurchaseOrder(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(order));
}

export async function createPurchaseOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createPurchaseOrderSchema });
  const body = request.body as CreatePurchaseOrderInput;
  const order = await purchaseOrdersService.createPurchaseOrder(body, request.user?.sub);
  reply
    .status(HTTP_STATUS.CREATED)
    .send(ApiResponse.created(order, "Purchase order created successfully"));
}

export async function updatePurchaseOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: purchaseOrderIdParamSchema, body: updatePurchaseOrderSchema });
  const { id } = request.params as PurchaseOrderIdParam;
  const body = request.body as UpdatePurchaseOrderInput;
  const order = await purchaseOrdersService.updatePurchaseOrder(id, body);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(order, "Purchase order updated successfully"));
}

export async function deletePurchaseOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: purchaseOrderIdParamSchema });
  const { id } = request.params as PurchaseOrderIdParam;
  await purchaseOrdersService.deletePurchaseOrder(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Purchase order deleted successfully"));
}

export async function getPurchaseOrderPdfController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: purchaseOrderIdParamSchema });
  const { id } = request.params as PurchaseOrderIdParam;
  const { buffer, filename } = await purchaseOrdersService.generatePurchaseOrderPdf(id);
  reply
    .status(HTTP_STATUS.OK)
    .header("Content-Type", "application/pdf")
    .header("Content-Disposition", `attachment; filename="${filename}"`)
    .send(buffer);
}

export async function getPurchaseOrderPrintHtmlController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: purchaseOrderIdParamSchema });
  const { id } = request.params as PurchaseOrderIdParam;
  const html = await purchaseOrdersService.generatePurchaseOrderPrintHtml(id);
  reply.status(HTTP_STATUS.OK).header("Content-Type", "text/html").send(html);
}

export async function sendPurchaseOrderEmailController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, {
    params: purchaseOrderIdParamSchema,
    body: sendPurchaseOrderEmailSchema,
  });
  const { id } = request.params as PurchaseOrderIdParam;
  const body = request.body as SendPurchaseOrderEmailInput;
  const order = await purchaseOrdersService.sendPurchaseOrderEmail(id, body);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(order, "Purchase order emailed successfully"));
}

export async function sendPurchaseOrderWhatsAppController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, {
    params: purchaseOrderIdParamSchema,
    body: sendPurchaseOrderWhatsAppSchema,
  });
  const { id } = request.params as PurchaseOrderIdParam;
  const body = request.body as SendPurchaseOrderWhatsAppInput;
  const order = await purchaseOrdersService.sendPurchaseOrderWhatsApp(id, body);
  reply
    .status(HTTP_STATUS.OK)
    .send(ApiResponse.ok(order, "Purchase order sent via WhatsApp successfully"));
}
