import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import {
  ApiResponse,
  HTTP_STATUS,
  validateRequest,
  ValidationError,
  formatZodErrors,
} from "@/core";
import * as productsService from "./products.service";
import { productIdParamSchema, type ProductIdParam } from "./products.validator";
import * as repo from "./products.repository";

const supplierRowSchema = z.object({
  supplierId: z.string().uuid("Supplier is required"),
  productCode: z.string().trim().max(100).nullable().optional(),
  purchaseUnitId: z.string().uuid().nullable().optional(),
  leadTimeDays: z.coerce.number().int().min(0).optional(),
  moq: z.coerce.number().min(0).optional(),
  isPreferred: z.boolean().optional(),
  defaultPrice: z.coerce.number().min(0).optional(),
});

const saveSuppliersSchema = z.object({ suppliers: z.array(supplierRowSchema) });
const saveSpecsSchema = z.object({ specificationsData: z.record(z.string(), z.string()) });

const attachmentIdParamSchema = productIdParamSchema.extend({
  attachmentId: z.string().uuid("Invalid attachment id"),
});

function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const errors = formatZodErrors(parsed.error, "body");
    throw new ValidationError(errors, errors[0]?.message ?? "Validation failed");
  }
  return parsed.data;
}

export async function getSuppliersController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: productIdParamSchema });
  const { id } = request.params as ProductIdParam;
  const rows = await repo.getProductSuppliers(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(rows));
}

export async function saveSuppliersController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: productIdParamSchema });
  const { id } = request.params as ProductIdParam;
  const body = parseBody(saveSuppliersSchema, request.body);
  await productsService.saveProductSuppliers(id, body.suppliers);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Suppliers saved"));
}

export async function getAttachmentsController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: productIdParamSchema });
  const { id } = request.params as ProductIdParam;
  const rows = await repo.getProductAttachments(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(rows));
}

export async function addAttachmentController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: productIdParamSchema });
  const { id } = request.params as ProductIdParam;
  let file: { buffer: Buffer; filename: string; mimetype: string } | undefined;
  let type = "other";
  for await (const part of request.parts()) {
    if (part.type === "file") {
      const buffer = await part.toBuffer();
      file = { buffer, filename: part.filename ?? "attachment", mimetype: part.mimetype };
    } else if (part.fieldname === "type") {
      type = String(part.value);
    }
  }
  if (!file) throw new ValidationError([], "No file uploaded");
  const attachment = await productsService.addProductAttachment(id, file, type);
  reply.status(HTTP_STATUS.CREATED).send(ApiResponse.created(attachment, "Attachment uploaded"));
}

export async function deleteAttachmentController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: attachmentIdParamSchema });
  const params = request.params as { id: string; attachmentId: string };
  await productsService.removeProductAttachment(params.id, params.attachmentId);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Attachment deleted"));
}

export async function saveSpecificationsController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: productIdParamSchema });
  const { id } = request.params as ProductIdParam;
  const body = parseBody(saveSpecsSchema, request.body);
  await productsService.saveProductSpecifications(id, body.specificationsData);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Specifications saved"));
}
