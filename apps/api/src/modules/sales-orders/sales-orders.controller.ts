import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as salesOrdersService from "./sales-orders.service";
import {
  salesOrderIdParamSchema,
  createSalesOrderSchema,
  updateSalesOrderSchema,
  listSalesOrdersQuerySchema,
  sendSalesOrderEmailSchema,
  sendSalesOrderWhatsAppSchema,
  deliverSalesOrderSchema,
  type SalesOrderIdParam,
  type CreateSalesOrderInput,
  type UpdateSalesOrderInput,
  type ListSalesOrdersQuery,
  type SendSalesOrderEmailInput,
  type SendSalesOrderWhatsAppInput,
  type DeliverSalesOrderInput,
} from "./sales-orders.validator";

export async function listSalesOrdersController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listSalesOrdersQuerySchema });
  const query = request.query as ListSalesOrdersQuery;
  const { data, meta } = await salesOrdersService.listSalesOrders(query);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.paginated(data, meta));
}

export async function getSalesOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: salesOrderIdParamSchema });
  const { id } = request.params as SalesOrderIdParam;
  const order = await salesOrdersService.getSalesOrder(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(order));
}

export async function getSalesOrderSummaryController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const summary = await salesOrdersService.getSalesOrderSummary();
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(summary));
}

export async function createSalesOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createSalesOrderSchema });
  const body = request.body as CreateSalesOrderInput;
  const order = await salesOrdersService.createSalesOrder(body, request.user?.sub);
  reply
    .status(HTTP_STATUS.CREATED)
    .send(ApiResponse.created(order, "Sales order created successfully"));
}

export async function updateSalesOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: salesOrderIdParamSchema, body: updateSalesOrderSchema });
  const { id } = request.params as SalesOrderIdParam;
  const body = request.body as UpdateSalesOrderInput;
  const order = await salesOrdersService.updateSalesOrder(id, body);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(order, "Sales order updated successfully"));
}

export async function deleteSalesOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: salesOrderIdParamSchema });
  const { id } = request.params as SalesOrderIdParam;
  await salesOrdersService.deleteSalesOrder(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Sales order deleted successfully"));
}

export async function confirmSalesOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: salesOrderIdParamSchema });
  const { id } = request.params as SalesOrderIdParam;
  const order = await salesOrdersService.confirmSalesOrder(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(order, "Sales order confirmed successfully"));
}

export async function cancelSalesOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: salesOrderIdParamSchema });
  const { id } = request.params as SalesOrderIdParam;
  const order = await salesOrdersService.cancelSalesOrder(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(order, "Sales order cancelled successfully"));
}

export async function duplicateSalesOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: salesOrderIdParamSchema });
  const { id } = request.params as SalesOrderIdParam;
  const order = await salesOrdersService.duplicateSalesOrder(id, request.user?.sub);
  reply
    .status(HTTP_STATUS.CREATED)
    .send(ApiResponse.created(order, "Sales order duplicated successfully"));
}

export async function getSalesOrderPdfController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: salesOrderIdParamSchema });
  const { id } = request.params as SalesOrderIdParam;
  const { buffer, filename } = await salesOrdersService.generateSalesOrderPdf(id);
  reply
    .status(HTTP_STATUS.OK)
    .header("Content-Type", "application/pdf")
    .header("Content-Disposition", `attachment; filename="${filename}"`)
    .send(buffer);
}

export async function getSalesOrderPrintHtmlController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: salesOrderIdParamSchema });
  const { id } = request.params as SalesOrderIdParam;
  const html = await salesOrdersService.generateSalesOrderPrintHtml(id);
  reply.status(HTTP_STATUS.OK).header("Content-Type", "text/html").send(html);
}

export async function sendSalesOrderEmailController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: salesOrderIdParamSchema, body: sendSalesOrderEmailSchema });
  const { id } = request.params as SalesOrderIdParam;
  const body = request.body as SendSalesOrderEmailInput;
  const order = await salesOrdersService.sendSalesOrderEmail(id, body);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(order, "Sales order emailed successfully"));
}

export async function sendSalesOrderWhatsAppController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: salesOrderIdParamSchema, body: sendSalesOrderWhatsAppSchema });
  const { id } = request.params as SalesOrderIdParam;
  const body = request.body as SendSalesOrderWhatsAppInput;
  const order = await salesOrdersService.sendSalesOrderWhatsApp(id, body);
  reply
    .status(HTTP_STATUS.OK)
    .send(ApiResponse.ok(order, "Sales order sent via WhatsApp successfully"));
}

export async function deliverSalesOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: salesOrderIdParamSchema, body: deliverSalesOrderSchema });
  const { id } = request.params as SalesOrderIdParam;
  const body = deliverSalesOrderSchema.parse(request.body ?? {});
  const order = await salesOrdersService.deliverSalesOrder(
    id,
    body as DeliverSalesOrderInput,
    request.user?.sub,
  );
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(order, "Delivery recorded"));
}
