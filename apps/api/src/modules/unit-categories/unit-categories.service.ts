import { ConflictError, NotFoundError } from "@/core";
import { buildPaginationMeta, type PaginationMeta } from "@/types/common";
import { dispatchWebhookEvent } from "@/modules/webhooks/webhooks.dispatcher";
import { UNIT_CATEGORY_EVENTS } from "@/modules/webhooks/webhooks.events";
import { generateNextId } from "@/modules/id-configurations/id-configurations.service";
import type { UnitCategory } from "@wareflow/db";
import type { UnitCategoryResponse } from "./unit-categories.types";
import type {
  CreateUnitCategoryInput,
  ListUnitCategoriesQuery,
  UpdateUnitCategoryInput,
} from "./unit-categories.validator";
import * as unitCategoriesRepository from "./unit-categories.repository";

function toResponse(category: UnitCategory, unitsCount: number): UnitCategoryResponse {
  return {
    id: category.id,
    code: category.code ?? null,
    name: category.name,
    description: category.description,
    status: category.isActive ? "active" : "inactive",
    unitsCount,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

export async function listUnitCategories(
  query: ListUnitCategoriesQuery,
): Promise<{ data: UnitCategoryResponse[]; meta: PaginationMeta }> {
  const { rows, total } = await unitCategoriesRepository.listUnitCategories({
    page: query.page,
    limit: query.limit,
    search: query.search,
    status: query.status,
    sort: query.sort,
    order: query.order,
  });

  const counts = await unitCategoriesRepository.countUnitsForCategories(rows.map((r) => r.id));

  return {
    data: rows.map((r) => toResponse(r, counts.get(r.id) ?? 0)),
    meta: buildPaginationMeta(total, query.page, query.limit),
  };
}

export async function getUnitCategory(id: string): Promise<UnitCategoryResponse> {
  const category = await unitCategoriesRepository.findUnitCategoryById(id);
  if (!category) {
    throw new NotFoundError("Unit Category", id);
  }
  const unitsCount = await unitCategoriesRepository.countUnitsForCategory(id);
  return toResponse(category, unitsCount);
}

export async function createUnitCategory(
  input: CreateUnitCategoryInput,
): Promise<UnitCategoryResponse> {
  const existing = await unitCategoriesRepository.findUnitCategoryByName(input.name);
  if (existing) {
    throw new ConflictError(`A unit category named "${input.name}" already exists`);
  }

  const code = await generateNextId("unit_categories");

  const created = await unitCategoriesRepository.insertUnitCategory({
    name: input.name,
    code,
    description: input.description ?? null,
    isActive: input.isActive ?? true,
  });

  const response = toResponse(created, 0);
  dispatchWebhookEvent(UNIT_CATEGORY_EVENTS.created, response);
  return response;
}

export async function updateUnitCategory(
  id: string,
  input: UpdateUnitCategoryInput,
): Promise<UnitCategoryResponse> {
  const existing = await unitCategoriesRepository.findUnitCategoryById(id);
  if (!existing) {
    throw new NotFoundError("Unit Category", id);
  }

  if (input.name && input.name.toLowerCase() !== existing.name.toLowerCase()) {
    const duplicate = await unitCategoriesRepository.findUnitCategoryByName(input.name, id);
    if (duplicate) {
      throw new ConflictError(`A unit category named "${input.name}" already exists`);
    }
  }

  const changes: Parameters<typeof unitCategoriesRepository.updateUnitCategory>[1] = {};
  if (input.name !== undefined) {
    changes.name = input.name;
  }
  if (input.description !== undefined) {
    changes.description = input.description ?? null;
  }
  if (input.isActive !== undefined) {
    changes.isActive = input.isActive;
  }

  const updated = await unitCategoriesRepository.updateUnitCategory(id, changes);
  const result = updated ?? existing;
  const unitsCount = await unitCategoriesRepository.countUnitsForCategory(id);

  const response = toResponse(result, unitsCount);
  dispatchWebhookEvent(UNIT_CATEGORY_EVENTS.updated, response);
  return response;
}

export async function deleteUnitCategory(id: string): Promise<void> {
  const existing = await unitCategoriesRepository.findUnitCategoryById(id);
  if (!existing) {
    throw new NotFoundError("Unit Category", id);
  }

  const unitsCount = await unitCategoriesRepository.countUnitsForCategory(id);
  if (unitsCount > 0) {
    throw new ConflictError(
      `This Unit Category cannot be deleted because it is assigned to ${unitsCount} unit${unitsCount === 1 ? "" : "s"}.`,
    );
  }

  const snapshot = toResponse(existing, 0);
  await unitCategoriesRepository.softDeleteUnitCategory(id);
  dispatchWebhookEvent(UNIT_CATEGORY_EVENTS.deleted, snapshot);
}
