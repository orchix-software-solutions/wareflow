import { ConflictError, NotFoundError, BadRequestError } from "@/core";
import { buildPaginationMeta, type PaginationMeta } from "@/types/common";
import { uploadFile } from "@/infra";
import { generateNextId } from "@/modules/id-configurations/id-configurations.service";
import { getTemplate } from "@/modules/specification-templates/specification-templates.service";
import { recordStockMovement } from "@/modules/stock-movements/inventory-movement.service";
import type {
  ProductResponse,
  ProductSupplierResponse,
  ProductAttachmentResponse,
} from "./products.types";
import type {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput,
} from "./products.validator";
import * as repo from "./products.repository";
import type { ProductWithNames } from "./products.repository";

const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/svg+xml"]);

export interface ImageUpload {
  buffer: Buffer;
  filename: string;
  mimetype: string;
}

export interface SupplierRowInput {
  supplierId: string;
  productCode?: string | null;
  purchaseUnitId?: string | null;
  leadTimeDays?: number;
  moq?: number;
  isPreferred?: boolean;
  defaultPrice?: number;
}

const numOrNull = (v: string | null) => (v === null ? null : Number(v));

// Each item module has its own ID sequence (RM-/SFG-/FG-/CON-); generic products fall
// back to the shared "products" sequence (PROD-). Keys match id-configuration MODULES.
const CATEGORY_ID_MODULE: Record<string, string> = {
  raw_material: "raw_materials",
  semi_finished_good: "semi_finished_goods",
  finished_good: "finished_goods",
  consumable: "consumables",
};

function toResponse(
  row: ProductWithNames,
  availableStock: number,
  supplierRows: ProductSupplierResponse[] = [],
  attachmentRows: ProductAttachmentResponse[] = [],
): ProductResponse {
  return {
    id: row.id,
    code: row.code ?? null,
    name: row.name,
    sku: row.sku,
    barcode: row.barcode ?? null,
    imageUrl: row.imageUrl ?? null,
    description: row.description ?? null,
    notes: row.notes ?? null,
    status: row.isActive ? "active" : "inactive",

    unitId: row.unitId,
    unitName: row.unitName ?? "",
    productTypeId: row.productTypeId ?? null,
    productTypeName: row.productTypeName ?? null,
    itemCategory: row.itemCategory ?? null,
    specificationTemplateId: row.specificationTemplateId ?? null,
    purchaseConversionFactor: Number(row.purchaseConversionFactor),
    salesConversionFactor: Number(row.salesConversionFactor),

    trackInventory: row.trackInventory,
    warehouseId: row.warehouseId ?? null,
    warehouseName: row.warehouseName ?? null,
    availableStock,
    openingStock: row.openingStock,
    reorderLevel: row.reorderLevel,
    minStock: row.minStock,
    maxStock: row.maxStock,

    costPrice: Number(row.costPrice),
    sellingPrice: Number(row.sellingPrice),
    mrp: Number(row.mrp),
    taxRate: Number(row.taxRate),
    taxIncluded: row.taxIncluded,

    defaultSupplier: row.defaultSupplierId ?? null,
    defaultSupplierName: row.supplierName ?? null,
    supplierSku: row.supplierSku ?? null,
    purchasePrice: Number(row.purchasePrice),

    weight: numOrNull(row.weight),
    length: numOrNull(row.length),
    width: numOrNull(row.width),
    height: numOrNull(row.height),

    purchaseUnitId: row.purchaseUnitId ?? null,
    purchaseUnitName: row.purchaseUnitName ?? null,
    salesUnitId: row.salesUnitId ?? null,
    salesUnitName: row.salesUnitName ?? null,
    manufacturingUnitId: row.manufacturingUnitId ?? null,
    manufacturingUnitName: row.manufacturingUnitName ?? null,
    safetyStock: row.safetyStock,
    openingStockValue: Number(row.openingStockValue),
    averageCost: Number(row.averageCost),
    standardCost: Number(row.standardCost),
    hsnCode: row.hsnCode ?? null,
    gstPercentage: Number(row.gstPercentage),
    taxCategory: row.taxCategory ?? null,
    specificationsData: (row.specificationsData as Record<string, string> | null) ?? null,

    suppliers: supplierRows,
    attachments: attachmentRows,

    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function uploadImage(image: ImageUpload): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(image.mimetype)) {
    throw new BadRequestError(`Unsupported image type: ${image.mimetype}`);
  }
  const objectKey = `products/${Date.now()}-${image.filename}`;
  const uploaded = await uploadFile({
    buffer: image.buffer,
    objectKey,
    mimeType: image.mimetype,
  });
  return uploaded.url;
}

async function fetchSubResources(
  productId: string,
): Promise<{
  supplierRows: ProductSupplierResponse[];
  attachmentRows: ProductAttachmentResponse[];
}> {
  const [rawSuppliers, rawAttachments] = await Promise.all([
    repo.getProductSuppliers(productId),
    repo.getProductAttachments(productId),
  ]);
  const supplierRows: ProductSupplierResponse[] = rawSuppliers.map((s) => ({
    id: s.id,
    supplierId: s.supplierId,
    supplierName: s.supplierName,
    productCode: s.productCode ?? null,
    purchaseUnitId: s.purchaseUnitId ?? null,
    purchaseUnitName: s.purchaseUnitName ?? null,
    leadTimeDays: s.leadTimeDays,
    moq: Number(s.moq),
    isPreferred: s.isPreferred,
    defaultPrice: Number(s.defaultPrice),
    sortOrder: s.sortOrder,
  }));
  const attachmentRows: ProductAttachmentResponse[] = rawAttachments.map((a) => ({
    id: a.id,
    type: a.type,
    url: a.url,
    fileName: a.fileName,
    fileSize: a.fileSize,
    mimeType: a.mimeType,
    sortOrder: a.sortOrder,
  }));
  return { supplierRows, attachmentRows };
}

export async function listProducts(
  query: ListProductsQuery,
): Promise<{ data: ProductResponse[]; meta: PaginationMeta }> {
  const { rows, total } = await repo.listProducts({
    page: query.page,
    limit: query.limit,
    search: query.search,
    status: query.status,
    warehouseId: query.warehouseId,
    productTypeId: query.productTypeId,
    itemCategory: query.itemCategory,
    sort: query.sort,
    order: query.order,
  });

  const stock = await repo.getStockByProduct(rows.map((r) => r.id));

  return {
    data: rows.map((r) => toResponse(r, stock.get(r.id) ?? 0)),
    meta: buildPaginationMeta(total, query.page, query.limit),
  };
}

export async function getProduct(id: string): Promise<ProductResponse> {
  const row = await repo.findProductById(id);
  if (!row) throw new NotFoundError("Product", id);
  const [stock, { supplierRows, attachmentRows }] = await Promise.all([
    repo.getStockByProduct([id]),
    fetchSubResources(id),
  ]);
  return toResponse(row, stock.get(id) ?? 0, supplierRows, attachmentRows);
}

export async function createProduct(
  input: CreateProductInput,
  image?: ImageUpload,
  userId?: string,
): Promise<ProductResponse> {
  const duplicate = await repo.findProductBySku(input.sku);
  if (duplicate) {
    throw new ConflictError(`A product with SKU "${input.sku}" already exists`);
  }

  const idModule = (input.itemCategory && CATEGORY_ID_MODULE[input.itemCategory]) || "products";
  const code = await generateNextId(idModule);
  const imageUrl = image ? await uploadImage(image) : (input.imageUrl ?? null);
  const trackInventory = input.trackInventory ?? true;

  const created = await repo.insertProduct({
    code,
    name: input.name,
    sku: input.sku,
    barcode: input.barcode ?? null,
    imageUrl,
    description: input.description ?? null,
    notes: input.notes ?? null,
    isActive: input.isActive ?? true,
    unitId: input.unitId,
    productTypeId: input.productTypeId,
    itemCategory: input.itemCategory ?? null,
    specificationTemplateId: input.specificationTemplateId ?? null,
    purchaseConversionFactor: String(input.purchaseConversionFactor),
    salesConversionFactor: String(input.salesConversionFactor),
    trackInventory,
    warehouseId: input.warehouseId ?? null,
    openingStock: input.openingStock,
    reorderLevel: input.reorderLevel,
    minStock: input.minStock,
    maxStock: input.maxStock,
    costPrice: String(input.costPrice),
    sellingPrice: String(input.sellingPrice),
    mrp: String(input.mrp),
    taxRate: String(input.taxRate),
    taxIncluded: input.taxIncluded ?? false,
    defaultSupplierId: input.defaultSupplier ?? null,
    supplierSku: input.supplierSku ?? null,
    purchasePrice: String(input.purchasePrice),
    weight: input.weight != null ? String(input.weight) : null,
    length: input.length != null ? String(input.length) : null,
    width: input.width != null ? String(input.width) : null,
    height: input.height != null ? String(input.height) : null,
    purchaseUnitId: input.purchaseUnitId ?? null,
    salesUnitId: input.salesUnitId ?? null,
    manufacturingUnitId: input.manufacturingUnitId ?? null,
    safetyStock: input.safetyStock,
    openingStockValue: String(input.openingStockValue),
    averageCost: String(input.averageCost),
    standardCost: String(input.standardCost),
    hsnCode: input.hsnCode ?? null,
    gstPercentage: String(input.gstPercentage),
    taxCategory: input.taxCategory ?? null,
  });

  if (trackInventory && input.warehouseId && input.openingStock > 0) {
    await recordStockMovement({
      productId: created.id,
      warehouseId: input.warehouseId,
      type: "opening_stock",
      quantity: input.openingStock,
      referenceType: "product",
      referenceId: created.id,
      createdBy: userId,
    });
  }

  return getProduct(created.id);
}

export async function updateProduct(
  id: string,
  input: UpdateProductInput,
  image?: ImageUpload,
): Promise<ProductResponse> {
  const existing = await repo.findProductById(id);
  if (!existing) throw new NotFoundError("Product", id);

  if (input.sku && input.sku.toLowerCase() !== existing.sku.toLowerCase()) {
    const duplicate = await repo.findProductBySku(input.sku, id);
    if (duplicate) {
      throw new ConflictError(`A product with SKU "${input.sku}" already exists`);
    }
  }

  const changes: Parameters<typeof repo.updateProduct>[1] = {};
  if (input.name !== undefined) changes.name = input.name;
  if (input.sku !== undefined) changes.sku = input.sku;
  if (input.barcode !== undefined) changes.barcode = input.barcode ?? null;
  if (input.description !== undefined) changes.description = input.description ?? null;
  if (input.notes !== undefined) changes.notes = input.notes ?? null;
  if (input.isActive !== undefined) changes.isActive = input.isActive;
  if (input.unitId !== undefined) changes.unitId = input.unitId;
  if (input.productTypeId !== undefined) changes.productTypeId = input.productTypeId;
  if (input.itemCategory !== undefined) changes.itemCategory = input.itemCategory ?? null;
  if (input.specificationTemplateId !== undefined)
    changes.specificationTemplateId = input.specificationTemplateId ?? null;
  if (input.purchaseConversionFactor !== undefined)
    changes.purchaseConversionFactor = String(input.purchaseConversionFactor);
  if (input.salesConversionFactor !== undefined)
    changes.salesConversionFactor = String(input.salesConversionFactor);
  if (input.trackInventory !== undefined) changes.trackInventory = input.trackInventory;
  if (input.warehouseId !== undefined) changes.warehouseId = input.warehouseId ?? null;
  if (input.openingStock !== undefined) changes.openingStock = input.openingStock;
  if (input.reorderLevel !== undefined) changes.reorderLevel = input.reorderLevel;
  if (input.minStock !== undefined) changes.minStock = input.minStock;
  if (input.maxStock !== undefined) changes.maxStock = input.maxStock;
  if (input.costPrice !== undefined) changes.costPrice = String(input.costPrice);
  if (input.sellingPrice !== undefined) changes.sellingPrice = String(input.sellingPrice);
  if (input.mrp !== undefined) changes.mrp = String(input.mrp);
  if (input.taxRate !== undefined) changes.taxRate = String(input.taxRate);
  if (input.taxIncluded !== undefined) changes.taxIncluded = input.taxIncluded;
  if (input.defaultSupplier !== undefined)
    changes.defaultSupplierId = input.defaultSupplier ?? null;
  if (input.supplierSku !== undefined) changes.supplierSku = input.supplierSku ?? null;
  if (input.purchasePrice !== undefined) changes.purchasePrice = String(input.purchasePrice);
  if (input.weight !== undefined)
    changes.weight = input.weight != null ? String(input.weight) : null;
  if (input.length !== undefined)
    changes.length = input.length != null ? String(input.length) : null;
  if (input.width !== undefined) changes.width = input.width != null ? String(input.width) : null;
  if (input.height !== undefined)
    changes.height = input.height != null ? String(input.height) : null;
  if (input.purchaseUnitId !== undefined) changes.purchaseUnitId = input.purchaseUnitId ?? null;
  if (input.salesUnitId !== undefined) changes.salesUnitId = input.salesUnitId ?? null;
  if (input.manufacturingUnitId !== undefined)
    changes.manufacturingUnitId = input.manufacturingUnitId ?? null;
  if (input.safetyStock !== undefined) changes.safetyStock = input.safetyStock;
  if (input.openingStockValue !== undefined)
    changes.openingStockValue = String(input.openingStockValue);
  if (input.averageCost !== undefined) changes.averageCost = String(input.averageCost);
  if (input.standardCost !== undefined) changes.standardCost = String(input.standardCost);
  if (input.hsnCode !== undefined) changes.hsnCode = input.hsnCode ?? null;
  if (input.gstPercentage !== undefined) changes.gstPercentage = String(input.gstPercentage);
  if (input.taxCategory !== undefined) changes.taxCategory = input.taxCategory ?? null;

  if (image) {
    changes.imageUrl = await uploadImage(image);
  } else if (input.imageUrl !== undefined) {
    changes.imageUrl = input.imageUrl ?? null;
  }

  await repo.updateProduct(id, changes);
  return getProduct(id);
}

export async function deleteProduct(id: string): Promise<void> {
  const existing = await repo.findProductById(id);
  if (!existing) throw new NotFoundError("Product", id);
  await repo.softDeleteProduct(id);
}

// ── Sub-resource services ──────────────────────────────────────────────────

export async function saveProductSuppliers(
  productId: string,
  rows: SupplierRowInput[],
): Promise<void> {
  const existing = await repo.findProductById(productId);
  if (!existing) throw new NotFoundError("Product", productId);
  await repo.replaceProductSuppliers(
    productId,
    rows.map((r, i) => ({
      productId,
      supplierId: r.supplierId,
      productCode: r.productCode ?? null,
      purchaseUnitId: r.purchaseUnitId ?? null,
      leadTimeDays: r.leadTimeDays ?? 0,
      moq: String(r.moq ?? 0),
      isPreferred: r.isPreferred ?? false,
      defaultPrice: String(r.defaultPrice ?? 0),
      sortOrder: i,
    })),
  );
}

export async function addProductAttachment(
  productId: string,
  file: { buffer: Buffer; filename: string; mimetype: string },
  type: string,
): Promise<ProductAttachmentResponse> {
  const existing = await repo.findProductById(productId);
  if (!existing) throw new NotFoundError("Product", productId);
  const objectKey = `products/${productId}/attachments/${Date.now()}-${file.filename}`;
  const { url } = await uploadFile({ buffer: file.buffer, objectKey, mimeType: file.mimetype });
  const row = await repo.insertProductAttachment({
    productId,
    type: type || "other",
    url,
    fileName: file.filename,
    fileSize: file.buffer.length,
    mimeType: file.mimetype,
  });
  return {
    id: row.id,
    type: row.type,
    url: row.url,
    fileName: row.fileName,
    fileSize: row.fileSize,
    mimeType: row.mimeType,
    sortOrder: row.sortOrder,
  };
}

export async function removeProductAttachment(
  _productId: string,
  attachmentId: string,
): Promise<void> {
  await repo.deleteProductAttachment(attachmentId);
}

export async function saveProductSpecifications(
  productId: string,
  data: Record<string, string>,
): Promise<void> {
  const existing = await repo.findProductById(productId);
  if (!existing) throw new NotFoundError("Product", productId);

  // Sanity-check numeric values against the template's Min/Max bounds at entry time
  // (a value outside the range means the wrong template or a data-entry mistake).
  if (existing.specificationTemplateId) {
    let template: Awaited<ReturnType<typeof getTemplate>> | null = null;
    try {
      template = await getTemplate(existing.specificationTemplateId);
    } catch {
      template = null; // template deleted — skip bound checks rather than block the save
    }
    for (const f of template?.fields ?? []) {
      if (f.dataType !== "number" && f.dataType !== "decimal") continue;
      const raw = data[f.fieldName];
      if (raw == null || raw === "") continue;
      const n = Number(raw);
      if (Number.isNaN(n)) throw new BadRequestError(`"${f.fieldName}" must be a number.`);
      if (f.minValue != null && n < f.minValue) {
        throw new BadRequestError(
          `"${f.fieldName}" (${n}) is below the template minimum of ${f.minValue}.`,
        );
      }
      if (f.maxValue != null && n > f.maxValue) {
        throw new BadRequestError(
          `"${f.fieldName}" (${n}) is above the template maximum of ${f.maxValue}.`,
        );
      }
    }
  }

  await repo.updateProduct(productId, { specificationsData: data });
}
