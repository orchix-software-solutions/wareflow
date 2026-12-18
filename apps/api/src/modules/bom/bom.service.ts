import { ConflictError, NotFoundError } from "@/core";
import { buildPaginationMeta, type PaginationMeta } from "@/types/common";
import { generateNextId } from "@/modules/id-configurations/id-configurations.service";
import type { BomResponse, BomComponentResponse } from "./bom.types";
import type { CreateBomInput, ListBomsQuery, UpdateBomInput } from "./bom.validator";
import * as repo from "./bom.repository";
import type { BomWithProduct, BomComponentWithNames } from "./bom.repository";

function toComponentResponse(row: BomComponentWithNames): BomComponentResponse {
  return {
    id: row.id,
    bomId: row.bomId,
    rawMaterialProductId: row.rawMaterialProductId,
    rawMaterialProductName: row.rawMaterialProductName ?? "",
    quantity: Number(row.quantity),
    unitId: row.unitId,
    unitName: row.unitName ?? "",
    wastePercentage: row.wastePercentage != null ? Number(row.wastePercentage) : null,
    notes: row.notes ?? null,
    sortOrder: row.sortOrder,
  };
}

function toResponse(row: BomWithProduct, components: BomComponentWithNames[]): BomResponse {
  return {
    id: row.id,
    bomNumber: row.bomNumber ?? null,
    finishedGoodProductId: row.finishedGoodProductId,
    finishedGoodProductName: row.finishedGoodProductName ?? "",
    finishedGoodProductType: row.finishedGoodProductType ?? null,
    version: row.version,
    description: row.description ?? null,
    status: row.status as BomResponse["status"],
    componentCount: row.componentCount ?? 0,
    totalQuantity: Number(row.totalQuantity ?? 0),
    components: components.map(toComponentResponse),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listBoms(
  query: ListBomsQuery,
): Promise<{ data: BomResponse[]; meta: PaginationMeta }> {
  const { rows, total } = await repo.listBoms({
    page: query.page,
    limit: query.limit,
    search: query.search,
    status: query.status,
    finishedGoodProductId: query.finishedGoodProductId,
    sort: query.sort,
    order: query.order,
  });
  return {
    data: rows.map((r) => toResponse(r, [])),
    meta: buildPaginationMeta(total, query.page, query.limit),
  };
}

export async function getBom(id: string): Promise<BomResponse> {
  const row = await repo.findBomById(id);
  if (!row) throw new NotFoundError("BOM", id);
  const components = await repo.findComponentsForBom(id);
  return toResponse(row, components);
}

function checkDuplicateComponents(components: CreateBomInput["components"]): void {
  const seen = new Set<string>();
  for (const c of components) {
    if (seen.has(c.rawMaterialProductId)) {
      throw new ConflictError(
        "Duplicate raw material in BOM. Each raw material can only appear once.",
      );
    }
    seen.add(c.rawMaterialProductId);
  }
}

export async function createBom(input: CreateBomInput): Promise<BomResponse> {
  checkDuplicateComponents(input.components);

  if (input.status === "active") {
    const existing = await repo.findBomByProductAndVersion(
      input.finishedGoodProductId,
      input.version,
    );
    if (existing) {
      throw new ConflictError(
        `An active BOM for this product at version "${input.version}" already exists.`,
      );
    }
  }

  const bomNumber = await generateNextId("bom");

  const created = await repo.insertBom({
    bomNumber,
    finishedGoodProductId: input.finishedGoodProductId,
    version: input.version,
    description: input.description ?? null,
    status: input.status,
  });

  await repo.insertComponents(
    created.id,
    input.components.map((c, i) => ({
      rawMaterialProductId: c.rawMaterialProductId,
      quantity: String(c.quantity),
      unitId: c.unitId,
      wastePercentage: c.wastePercentage != null ? String(c.wastePercentage) : null,
      notes: c.notes ?? null,
      sortOrder: c.sortOrder ?? i,
    })),
  );

  return getBom(created.id);
}

export async function updateBom(id: string, input: UpdateBomInput): Promise<BomResponse> {
  const existing = await repo.findBomById(id);
  if (!existing) throw new NotFoundError("BOM", id);

  if (input.components) checkDuplicateComponents(input.components);

  const targetVersion = input.version ?? existing.version;
  const targetStatus = input.status ?? existing.status;
  if (targetStatus === "active") {
    const finishedGoodId = input.finishedGoodProductId ?? existing.finishedGoodProductId;
    const duplicate = await repo.findBomByProductAndVersion(finishedGoodId, targetVersion, id);
    if (duplicate) {
      throw new ConflictError(
        `An active BOM for this product at version "${targetVersion}" already exists.`,
      );
    }
  }

  const changes: Parameters<typeof repo.updateBom>[1] = {};
  if (input.finishedGoodProductId !== undefined)
    changes.finishedGoodProductId = input.finishedGoodProductId;
  if (input.version !== undefined) changes.version = input.version;
  if (input.description !== undefined) changes.description = input.description ?? null;
  if (input.status !== undefined) changes.status = input.status;

  await repo.updateBom(id, changes);

  if (input.components !== undefined) {
    await repo.deleteComponentsForBom(id);
    await repo.insertComponents(
      id,
      input.components.map((c, i) => ({
        rawMaterialProductId: c.rawMaterialProductId,
        quantity: String(c.quantity),
        unitId: c.unitId,
        wastePercentage: c.wastePercentage != null ? String(c.wastePercentage) : null,
        notes: c.notes ?? null,
        sortOrder: c.sortOrder ?? i,
      })),
    );
  }

  return getBom(id);
}

export async function deleteBom(id: string): Promise<void> {
  const existing = await repo.findBomById(id);
  if (!existing) throw new NotFoundError("BOM", id);

  await repo.softDeleteBom(id);
}
