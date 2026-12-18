import { ConflictError, NotFoundError } from "@/core";
import { buildPaginationMeta, type PaginationMeta } from "@/types/common";
import { generateNextId } from "@/modules/id-configurations/id-configurations.service";
import type { Warehouse } from "@wareflow/db";
import type { WarehouseResponse } from "./warehouses.types";
import type {
  CreateWarehouseInput,
  ListWarehousesQuery,
  UpdateWarehouseInput,
} from "./warehouses.validator";
import * as repo from "./warehouses.repository";

function toResponse(warehouse: Warehouse, productsCount = 0, totalStock = 0): WarehouseResponse {
  return {
    id: warehouse.id,
    code: warehouse.code ?? null,
    name: warehouse.name,
    contactPerson: warehouse.contactPerson ?? null,
    email: warehouse.email ?? null,
    phone: warehouse.phone ?? null,
    addressLine1: warehouse.addressLine1 ?? null,
    addressLine2: warehouse.addressLine2 ?? null,
    city: warehouse.city ?? null,
    state: warehouse.state ?? null,
    country: warehouse.country ?? null,
    postalCode: warehouse.postalCode ?? null,
    status: warehouse.isActive ? "active" : "inactive",
    productsCount,
    totalStock,
    createdAt: warehouse.createdAt.toISOString(),
    updatedAt: warehouse.updatedAt.toISOString(),
  };
}

export async function listWarehouses(
  query: ListWarehousesQuery,
): Promise<{ data: WarehouseResponse[]; meta: PaginationMeta }> {
  const { rows, total } = await repo.listWarehouses({
    page: query.page,
    limit: query.limit,
    search: query.search,
    status: query.status,
    sort: query.sort,
    order: query.order,
  });

  const ids = rows.map((r) => r.id);
  const [productCounts, stockTotals] = await Promise.all([
    repo.getProductCounts(ids),
    repo.getStockTotals(ids),
  ]);

  return {
    data: rows.map((w) => toResponse(w, productCounts.get(w.id) ?? 0, stockTotals.get(w.id) ?? 0)),
    meta: buildPaginationMeta(total, query.page, query.limit),
  };
}

export async function getWarehouse(id: string): Promise<WarehouseResponse> {
  const warehouse = await repo.findWarehouseById(id);
  if (!warehouse) throw new NotFoundError("Warehouse", id);

  const [productCounts, stockTotals] = await Promise.all([
    repo.getProductCounts([id]),
    repo.getStockTotals([id]),
  ]);

  return toResponse(warehouse, productCounts.get(id) ?? 0, stockTotals.get(id) ?? 0);
}

export async function createWarehouse(input: CreateWarehouseInput): Promise<WarehouseResponse> {
  const code = await generateNextId("warehouses");

  const created = await repo.insertWarehouse({
    code,
    name: input.name,
    contactPerson: input.contactPerson ?? null,
    email: input.email ?? null,
    phone: input.phone ?? null,
    addressLine1: input.addressLine1 ?? null,
    addressLine2: input.addressLine2 ?? null,
    city: input.city ?? null,
    state: input.state ?? null,
    country: input.country ?? null,
    postalCode: input.postalCode ?? null,
    isActive: input.isActive ?? true,
  });

  return toResponse(created);
}

export async function updateWarehouse(
  id: string,
  input: UpdateWarehouseInput,
): Promise<WarehouseResponse> {
  const existing = await repo.findWarehouseById(id);
  if (!existing) throw new NotFoundError("Warehouse", id);

  const changes: Parameters<typeof repo.updateWarehouse>[1] = {};
  if (input.name !== undefined) changes.name = input.name;
  if (input.contactPerson !== undefined) changes.contactPerson = input.contactPerson ?? null;
  if (input.email !== undefined) changes.email = input.email ?? null;
  if (input.phone !== undefined) changes.phone = input.phone ?? null;
  if (input.addressLine1 !== undefined) changes.addressLine1 = input.addressLine1 ?? null;
  if (input.addressLine2 !== undefined) changes.addressLine2 = input.addressLine2 ?? null;
  if (input.city !== undefined) changes.city = input.city ?? null;
  if (input.state !== undefined) changes.state = input.state ?? null;
  if (input.country !== undefined) changes.country = input.country ?? null;
  if (input.postalCode !== undefined) changes.postalCode = input.postalCode ?? null;
  if (input.isActive !== undefined) changes.isActive = input.isActive;

  const updated = await repo.updateWarehouse(id, changes);
  return getWarehouse((updated ?? existing).id);
}

export async function deleteWarehouse(id: string): Promise<void> {
  const existing = await repo.findWarehouseById(id);
  if (!existing) throw new NotFoundError("Warehouse", id);

  const productCount = await repo.countProductsForWarehouse(id);
  if (productCount > 0) {
    throw new ConflictError("Cannot delete a warehouse that has products assigned");
  }

  await repo.softDeleteWarehouse(id);
}
