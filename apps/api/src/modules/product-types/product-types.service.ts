import { ConflictError, NotFoundError } from "@/core";
import { buildPaginationMeta, type PaginationMeta } from "@/types/common";
import { dispatchWebhookEvent } from "@/modules/webhooks/webhooks.dispatcher";
import { PRODUCT_TYPE_EVENTS } from "@/modules/webhooks/webhooks.events";
import { generateNextId } from "@/modules/id-configurations/id-configurations.service";
import type { ProductType, ProductTypeFieldConfig } from "@wareflow/db";
import type { ProductTypeResponse } from "./product-types.types";
import type {
  CreateProductTypeInput,
  ListProductTypesQuery,
  UpdateProductTypeInput,
} from "./product-types.validator";
import * as productTypesRepository from "./product-types.repository";

function toResponse(productType: ProductType, productsCount: number): ProductTypeResponse {
  return {
    id: productType.id,
    code: productType.code ?? null,
    name: productType.name,
    description: productType.description,
    status: productType.isActive ? "active" : "inactive",
    fieldConfig: productType.fieldConfig ?? null,
    productsCount,
    createdAt: productType.createdAt.toISOString(),
    updatedAt: productType.updatedAt.toISOString(),
  };
}

/** The Inventory unit is mandatory for every type, so it is always forced on. */
function normalizeFieldConfig(
  config: ProductTypeFieldConfig | null | undefined,
): ProductTypeFieldConfig | null {
  if (!config) return null;
  return { ...config, units: { ...config.units, inventory: true } };
}

export async function listProductTypes(
  query: ListProductTypesQuery,
): Promise<{ data: ProductTypeResponse[]; meta: PaginationMeta }> {
  const { rows, total } = await productTypesRepository.listProductTypes({
    page: query.page,
    limit: query.limit,
    search: query.search,
    status: query.status,
    sort: query.sort,
    order: query.order,
  });

  const counts = await productTypesRepository.countProductsForTypes(rows.map((r) => r.id));

  return {
    data: rows.map((r) => toResponse(r, counts.get(r.id) ?? 0)),
    meta: buildPaginationMeta(total, query.page, query.limit),
  };
}

export async function getProductType(id: string): Promise<ProductTypeResponse> {
  const productType = await productTypesRepository.findProductTypeById(id);
  if (!productType) {
    throw new NotFoundError("Product Type", id);
  }
  const productsCount = await productTypesRepository.countProductsForType(id);
  return toResponse(productType, productsCount);
}

export async function createProductType(
  input: CreateProductTypeInput,
): Promise<ProductTypeResponse> {
  const existing = await productTypesRepository.findProductTypeByName(input.name);
  if (existing) {
    throw new ConflictError(`A product type named "${input.name}" already exists`);
  }

  const code = await generateNextId("product_types");

  const created = await productTypesRepository.insertProductType({
    name: input.name,
    code,
    description: input.description ?? null,
    isActive: input.isActive ?? true,
    fieldConfig: normalizeFieldConfig(input.fieldConfig),
  });

  const response = toResponse(created, 0);
  dispatchWebhookEvent(PRODUCT_TYPE_EVENTS.created, response);
  return response;
}

export async function updateProductType(
  id: string,
  input: UpdateProductTypeInput,
): Promise<ProductTypeResponse> {
  const existing = await productTypesRepository.findProductTypeById(id);
  if (!existing) {
    throw new NotFoundError("Product Type", id);
  }

  if (input.name && input.name.toLowerCase() !== existing.name.toLowerCase()) {
    const duplicate = await productTypesRepository.findProductTypeByName(input.name, id);
    if (duplicate) {
      throw new ConflictError(`A product type named "${input.name}" already exists`);
    }
  }

  const changes: Parameters<typeof productTypesRepository.updateProductType>[1] = {};
  if (input.name !== undefined) {
    changes.name = input.name;
  }
  if (input.description !== undefined) {
    changes.description = input.description ?? null;
  }
  if (input.isActive !== undefined) {
    changes.isActive = input.isActive;
  }
  if (input.fieldConfig !== undefined) {
    changes.fieldConfig = normalizeFieldConfig(input.fieldConfig);
  }

  const updated = await productTypesRepository.updateProductType(id, changes);
  const result = updated ?? existing;
  const productsCount = await productTypesRepository.countProductsForType(id);

  const response = toResponse(result, productsCount);
  dispatchWebhookEvent(PRODUCT_TYPE_EVENTS.updated, response);
  return response;
}

export async function deleteProductType(id: string): Promise<void> {
  const existing = await productTypesRepository.findProductTypeById(id);
  if (!existing) {
    throw new NotFoundError("Product Type", id);
  }

  const productsCount = await productTypesRepository.countProductsForType(id);
  if (productsCount > 0) {
    throw new ConflictError(
      `This Product Type cannot be deleted because it is assigned to ${productsCount} product${productsCount === 1 ? "" : "s"}.`,
    );
  }

  const snapshot = toResponse(existing, 0);
  await productTypesRepository.softDeleteProductType(id);
  dispatchWebhookEvent(PRODUCT_TYPE_EVENTS.deleted, snapshot);
}
