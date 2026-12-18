import { NotFoundError, BadRequestError } from "@/core";
import { buildPaginationMeta, type PaginationMeta } from "@/types/common";
import { deleteFile, uploadFile } from "@/infra";
import { generateNextId } from "@/modules/id-configurations/id-configurations.service";
import type { Supplier, SupplierDocument } from "@wareflow/db";
import type { SupplierResponse, SupplierDocumentResponse } from "./suppliers.types";
import type {
  CreateSupplierInput,
  ListSuppliersQuery,
  UpdateSupplierInput,
} from "./suppliers.validator";
import * as repo from "./suppliers.repository";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
]);

function toDocumentResponse(doc: SupplierDocument): SupplierDocumentResponse {
  return {
    id: doc.id,
    fileName: doc.fileName,
    fileType: doc.fileType,
    fileSize: doc.fileSize,
    url: doc.url,
    createdAt: doc.createdAt.toISOString(),
  };
}

function toResponse(supplier: Supplier, docs: SupplierDocument[] = []): SupplierResponse {
  return {
    id: supplier.id,
    code: supplier.code ?? null,
    name: supplier.name,
    contactPerson: supplier.contactPerson ?? null,
    email: supplier.email ?? null,
    phone: supplier.phone ?? null,
    website: supplier.website ?? null,
    taxId: supplier.taxId ?? null,
    paymentTerms: supplier.paymentTerms,
    addressLine1: supplier.addressLine1 ?? null,
    addressLine2: supplier.addressLine2 ?? null,
    city: supplier.city ?? null,
    state: supplier.state ?? null,
    country: supplier.country ?? null,
    postalCode: supplier.postalCode ?? null,
    notes: supplier.notes ?? null,
    status: supplier.isActive ? "active" : "inactive",
    documents: docs.map(toDocumentResponse),
    createdAt: supplier.createdAt.toISOString(),
    updatedAt: supplier.updatedAt.toISOString(),
  };
}

export async function listSuppliers(
  query: ListSuppliersQuery,
): Promise<{ data: SupplierResponse[]; meta: PaginationMeta }> {
  const { rows, total } = await repo.listSuppliers({
    page: query.page,
    limit: query.limit,
    search: query.search,
    status: query.status,
    paymentTerms: query.paymentTerms,
    sort: query.sort,
    order: query.order,
  });

  return {
    data: rows.map((s) => toResponse(s)),
    meta: buildPaginationMeta(total, query.page, query.limit),
  };
}

export async function getSupplier(id: string): Promise<SupplierResponse> {
  const supplier = await repo.findSupplierById(id);
  if (!supplier) throw new NotFoundError("Supplier", id);

  const docs = await repo.findDocumentsForSupplier(id);
  return toResponse(supplier, docs);
}

export async function createSupplier(input: CreateSupplierInput): Promise<SupplierResponse> {
  const code = await generateNextId("suppliers");

  const created = await repo.insertSupplier({
    code,
    name: input.name,
    contactPerson: input.contactPerson ?? null,
    email: input.email ?? null,
    phone: input.phone ?? null,
    website: input.website ?? null,
    taxId: input.taxId ?? null,
    paymentTerms: input.paymentTerms,
    addressLine1: input.addressLine1 ?? null,
    addressLine2: input.addressLine2 ?? null,
    city: input.city ?? null,
    state: input.state ?? null,
    country: input.country ?? null,
    postalCode: input.postalCode ?? null,
    notes: input.notes ?? null,
    isActive: input.isActive ?? true,
  });

  return toResponse(created);
}

export async function updateSupplier(
  id: string,
  input: UpdateSupplierInput,
): Promise<SupplierResponse> {
  const existing = await repo.findSupplierById(id);
  if (!existing) throw new NotFoundError("Supplier", id);

  const changes: Parameters<typeof repo.updateSupplier>[1] = {};
  if (input.name !== undefined) changes.name = input.name;
  if (input.contactPerson !== undefined) changes.contactPerson = input.contactPerson ?? null;
  if (input.email !== undefined) changes.email = input.email ?? null;
  if (input.phone !== undefined) changes.phone = input.phone ?? null;
  if (input.website !== undefined) changes.website = input.website ?? null;
  if (input.taxId !== undefined) changes.taxId = input.taxId ?? null;
  if (input.paymentTerms !== undefined) changes.paymentTerms = input.paymentTerms;
  if (input.addressLine1 !== undefined) changes.addressLine1 = input.addressLine1 ?? null;
  if (input.addressLine2 !== undefined) changes.addressLine2 = input.addressLine2 ?? null;
  if (input.city !== undefined) changes.city = input.city ?? null;
  if (input.state !== undefined) changes.state = input.state ?? null;
  if (input.country !== undefined) changes.country = input.country ?? null;
  if (input.postalCode !== undefined) changes.postalCode = input.postalCode ?? null;
  if (input.notes !== undefined) changes.notes = input.notes ?? null;
  if (input.isActive !== undefined) changes.isActive = input.isActive;

  const updated = await repo.updateSupplier(id, changes);
  const docs = await repo.findDocumentsForSupplier(id);
  return toResponse(updated ?? existing, docs);
}

export async function deleteSupplier(id: string): Promise<void> {
  const existing = await repo.findSupplierById(id);
  if (!existing) throw new NotFoundError("Supplier", id);
  await repo.softDeleteSupplier(id);
}

export interface DocumentUpload {
  buffer: Buffer;
  filename: string;
  mimetype: string;
  size: number;
}

export async function addDocument(
  supplierId: string,
  upload: DocumentUpload,
): Promise<SupplierDocumentResponse> {
  const supplier = await repo.findSupplierById(supplierId);
  if (!supplier) throw new NotFoundError("Supplier", supplierId);

  if (!ALLOWED_MIME_TYPES.has(upload.mimetype)) {
    throw new BadRequestError(`Unsupported file type: ${upload.mimetype}`);
  }

  const objectKey = `suppliers/${supplierId}/documents/${Date.now()}-${upload.filename}`;
  const uploaded = await uploadFile({
    buffer: upload.buffer,
    objectKey,
    mimeType: upload.mimetype,
  });

  const doc = await repo.insertSupplierDocument({
    supplierId,
    fileName: upload.filename,
    fileType: upload.mimetype,
    fileSize: upload.size,
    storageKey: uploaded.objectKey,
    url: uploaded.url,
  });

  return toDocumentResponse(doc);
}

export async function removeDocument(supplierId: string, documentId: string): Promise<void> {
  const supplier = await repo.findSupplierById(supplierId);
  if (!supplier) throw new NotFoundError("Supplier", supplierId);

  const doc = await repo.findDocumentById(supplierId, documentId);
  if (!doc) throw new NotFoundError("Document", documentId);

  await repo.deleteSupplierDocument(documentId);
  await deleteFile(doc.storageKey);
}
