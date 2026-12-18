import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as suppliersService from "./suppliers.service";
import {
  supplierIdParamSchema,
  documentIdParamSchema,
  createSupplierSchema,
  updateSupplierSchema,
  listSuppliersQuerySchema,
  type SupplierIdParam,
  type DocumentIdParam,
  type CreateSupplierInput,
  type UpdateSupplierInput,
  type ListSuppliersQuery,
} from "./suppliers.validator";

export async function listSuppliersController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listSuppliersQuerySchema });
  const query = request.query as ListSuppliersQuery;
  const { data, meta } = await suppliersService.listSuppliers(query);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.paginated(data, meta));
}

export async function getSupplierController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: supplierIdParamSchema });
  const { id } = request.params as SupplierIdParam;
  const supplier = await suppliersService.getSupplier(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(supplier));
}

export async function createSupplierController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createSupplierSchema });
  const body = request.body as CreateSupplierInput;
  const supplier = await suppliersService.createSupplier(body);
  reply
    .status(HTTP_STATUS.CREATED)
    .send(ApiResponse.created(supplier, "Supplier created successfully"));
}

export async function updateSupplierController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: supplierIdParamSchema, body: updateSupplierSchema });
  const { id } = request.params as SupplierIdParam;
  const body = request.body as UpdateSupplierInput;
  const supplier = await suppliersService.updateSupplier(id, body);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(supplier, "Supplier updated successfully"));
}

export async function deleteSupplierController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: supplierIdParamSchema });
  const { id } = request.params as SupplierIdParam;
  await suppliersService.deleteSupplier(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Supplier deleted successfully"));
}

export async function addDocumentController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: supplierIdParamSchema });
  const { id } = request.params as SupplierIdParam;

  const data = await request.file();
  if (!data) {
    reply.status(HTTP_STATUS.BAD_REQUEST).send(ApiResponse.ok(null, "No file uploaded"));
    return;
  }

  const buffer = await data.toBuffer();
  const doc = await suppliersService.addDocument(id, {
    buffer,
    filename: data.filename,
    mimetype: data.mimetype,
    size: buffer.length,
  });

  reply.status(HTTP_STATUS.CREATED).send(ApiResponse.created(doc, "Document uploaded"));
}

export async function removeDocumentController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: documentIdParamSchema });
  const { id, documentId } = request.params as DocumentIdParam;
  await suppliersService.removeDocument(id, documentId);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Document deleted"));
}
