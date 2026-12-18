import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as quotationsService from "./quotations.service";
import {
  quotationIdParamSchema,
  createQuotationSchema,
  updateQuotationSchema,
  listQuotationsSchema,
  sendQuotationEmailSchema,
  sendQuotationWhatsAppSchema,
  type QuotationIdParam,
  type CreateQuotationInput,
  type UpdateQuotationInput,
  type ListQuotationsQuery,
  type SendQuotationEmailInput,
  type SendQuotationWhatsAppInput,
} from "./quotations.validator";

export async function listQuotationsController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listQuotationsSchema });
  const query = request.query as ListQuotationsQuery;
  const result = await quotationsService.listQuotationsService(query);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result));
}

export async function getQuotationController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: quotationIdParamSchema });
  const { id } = request.params as QuotationIdParam;
  const quotation = await quotationsService.getQuotationService(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(quotation));
}

export async function createQuotationController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createQuotationSchema });
  const body = request.body as CreateQuotationInput;
  const quotation = await quotationsService.createQuotationService(body, request.user?.sub);
  reply
    .status(HTTP_STATUS.CREATED)
    .send(ApiResponse.created(quotation, "Quotation created successfully"));
}

export async function updateQuotationController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: quotationIdParamSchema, body: updateQuotationSchema });
  const { id } = request.params as QuotationIdParam;
  const body = request.body as UpdateQuotationInput;
  const quotation = await quotationsService.updateQuotationService(id, body);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(quotation, "Quotation updated successfully"));
}

export async function deleteQuotationController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: quotationIdParamSchema });
  const { id } = request.params as QuotationIdParam;
  await quotationsService.deleteQuotationService(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Quotation deleted successfully"));
}

export async function markQuotationSentController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: quotationIdParamSchema });
  const { id } = request.params as QuotationIdParam;
  const quotation = await quotationsService.markQuotationSent(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(quotation, "Quotation marked as sent"));
}

export async function cancelQuotationController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: quotationIdParamSchema });
  const { id } = request.params as QuotationIdParam;
  const quotation = await quotationsService.cancelQuotationService(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(quotation, "Quotation cancelled successfully"));
}

export async function duplicateQuotationController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: quotationIdParamSchema });
  const { id } = request.params as QuotationIdParam;
  const quotation = await quotationsService.duplicateQuotationService(id, request.user?.sub);
  reply
    .status(HTTP_STATUS.CREATED)
    .send(ApiResponse.created(quotation, "Quotation duplicated successfully"));
}

export async function sendQuotationEmailController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: quotationIdParamSchema, body: sendQuotationEmailSchema });
  const { id } = request.params as QuotationIdParam;
  const body = request.body as SendQuotationEmailInput;
  const quotation = await quotationsService.sendQuotationEmail(id, body);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(quotation, "Quotation emailed successfully"));
}

export async function sendQuotationWhatsAppController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: quotationIdParamSchema, body: sendQuotationWhatsAppSchema });
  const { id } = request.params as QuotationIdParam;
  const body = request.body as SendQuotationWhatsAppInput;
  const quotation = await quotationsService.sendQuotationWhatsApp(id, body);
  reply
    .status(HTTP_STATUS.OK)
    .send(ApiResponse.ok(quotation, "Quotation sent via WhatsApp successfully"));
}

export async function getQuotationPrintController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: quotationIdParamSchema });
  const { id } = request.params as QuotationIdParam;
  const html = await quotationsService.buildQuotationPrintHtml(id);
  reply.status(HTTP_STATUS.OK).header("Content-Type", "text/html").send(html);
}

export async function getQuotationPdfController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: quotationIdParamSchema });
  const { id } = request.params as QuotationIdParam;
  const { buffer, filename } = await quotationsService.generateQuotationPdf(id);
  reply
    .status(HTTP_STATUS.OK)
    .header("Content-Type", "application/pdf")
    .header("Content-Disposition", `attachment; filename="${filename}"`)
    .send(buffer);
}
