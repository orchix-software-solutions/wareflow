import { BadRequestError, ConflictError, NotFoundError } from "@/core";
import { buildPaginationMeta, type PaginationMeta } from "@/types/common";
import { dispatchWebhookEvent } from "@/modules/webhooks/webhooks.dispatcher";
import { UNIT_EVENTS } from "@/modules/webhooks/webhooks.events";
import { generateNextId } from "@/modules/id-configurations/id-configurations.service";
import * as unitCategoriesRepository from "@/modules/unit-categories/unit-categories.repository";
import type { UnitResponse } from "./units.types";
import type {
  ConvertUnitInput,
  CreateUnitInput,
  ListUnitsQuery,
  UpdateUnitInput,
} from "./units.validator";
import * as unitsRepository from "./units.repository";
import type { UnitWithNames } from "./units.repository";
import * as unitConversionService from "./unit-conversion.service";

function toResponse(unit: UnitWithNames): UnitResponse {
  return {
    id: unit.id,
    code: unit.code ?? null,
    name: unit.name,
    shortCode: unit.shortCode,
    description: unit.description,
    isDefault: unit.isDefault,
    status: unit.isActive ? "active" : "inactive",

    categoryId: unit.categoryId,
    categoryName: unit.categoryName,
    supportsConversion: unit.supportsConversion,
    isBaseUnit: unit.isBaseUnit,
    baseUnitId: unit.baseUnitId,
    baseUnitName: unit.baseUnitName,
    baseUnitShortCode: unit.baseUnitShortCode,
    conversionFactor: Number(unit.conversionFactor),

    createdBy: unit.createdBy,
    createdByName: unit.createdByName,

    createdAt: unit.createdAt.toISOString(),
    updatedAt: unit.updatedAt.toISOString(),
  };
}

interface ConversionFields {
  categoryId: string;
  supportsConversion: boolean;
  isBaseUnit: boolean;
  baseUnitId: string | null;
  conversionFactor: number;
}

/**
 * Normalizes and validates a unit's category/conversion state. The single
 * choke point for every conversion business rule: one base unit per
 * category, base units always have factor 1 / no baseUnitId, non-base
 * convertible units must reference an actual base unit in the same
 * category (which also rules out cross-category conversion, self-reference,
 * and multi-level chains — a baseUnitId can only ever point at a unit that
 * is itself flagged as the base).
 */
async function resolveConversionFields(
  input: ConversionFields,
  excludeId?: string,
): Promise<ConversionFields> {
  if (!input.supportsConversion) {
    return { ...input, isBaseUnit: false, baseUnitId: null, conversionFactor: 1 };
  }

  if (input.isBaseUnit) {
    const existingBase = await unitsRepository.findBaseUnitInCategory(input.categoryId, excludeId);
    if (existingBase) {
      throw new ConflictError(
        `This category already has a base unit ("${existingBase.name}"). Only one base unit is allowed per category.`,
      );
    }
    return { ...input, baseUnitId: null, conversionFactor: 1 };
  }

  if (!input.baseUnitId) {
    throw new BadRequestError("Base unit is required for a non-base unit that supports conversion");
  }
  if (excludeId && input.baseUnitId === excludeId) {
    throw new BadRequestError("A unit cannot reference itself as its base unit");
  }
  const base = await unitsRepository.findUnitById(input.baseUnitId);
  if (!base) {
    throw new NotFoundError("Unit", input.baseUnitId);
  }
  if (!base.isBaseUnit) {
    throw new BadRequestError(
      `"${base.name}" is not a base unit — conversions must always go through the category's base unit`,
    );
  }
  if (base.categoryId !== input.categoryId) {
    throw new BadRequestError("Cannot convert between different unit categories");
  }
  if (input.conversionFactor <= 0) {
    throw new BadRequestError("Conversion factor must be greater than zero");
  }
  return input;
}

export async function listUnits(
  query: ListUnitsQuery,
): Promise<{ data: UnitResponse[]; meta: PaginationMeta }> {
  const { rows, total } = await unitsRepository.listUnits({
    page: query.page,
    limit: query.limit,
    search: query.search,
    status: query.status,
    categoryId: query.categoryId,
    sort: query.sort,
    order: query.order,
  });

  return {
    data: rows.map(toResponse),
    meta: buildPaginationMeta(total, query.page, query.limit),
  };
}

export async function getUnit(id: string): Promise<UnitResponse> {
  const unit = await unitsRepository.findUnitWithNamesById(id);
  if (!unit) {
    throw new NotFoundError("Unit", id);
  }
  return toResponse(unit);
}

export async function createUnit(input: CreateUnitInput, userId?: string): Promise<UnitResponse> {
  const existingByName = await unitsRepository.findUnitByName(input.name);
  if (existingByName) {
    throw new ConflictError(`A unit named "${input.name}" already exists`);
  }

  const existingByShortCode = await unitsRepository.findUnitByShortCode(input.shortCode);
  if (existingByShortCode) {
    throw new ConflictError(`A unit with short code "${input.shortCode}" already exists`);
  }

  const category = await unitCategoriesRepository.findUnitCategoryById(input.categoryId);
  if (!category) {
    throw new NotFoundError("Unit Category", input.categoryId);
  }

  const conversion = await resolveConversionFields({
    categoryId: input.categoryId,
    supportsConversion: input.supportsConversion ?? false,
    isBaseUnit: input.isBaseUnit ?? false,
    baseUnitId: input.baseUnitId ?? null,
    conversionFactor: input.conversionFactor ?? 1,
  });

  const code = await generateNextId("units");

  const created = await unitsRepository.insertUnit({
    name: input.name,
    code,
    shortCode: input.shortCode,
    description: input.description ?? null,
    isActive: input.isActive ?? true,
    isDefault: false,
    categoryId: conversion.categoryId,
    supportsConversion: conversion.supportsConversion,
    isBaseUnit: conversion.isBaseUnit,
    baseUnitId: conversion.baseUnitId,
    conversionFactor: String(conversion.conversionFactor),
    createdBy: userId ?? null,
  });

  let result = created;
  if (input.isDefault === true) {
    result = (await unitsRepository.setAsDefault(created.id)) ?? created;
  }

  const response = await getUnit(result.id);
  dispatchWebhookEvent(UNIT_EVENTS.created, response);
  return response;
}

export async function updateUnit(id: string, input: UpdateUnitInput): Promise<UnitResponse> {
  const existing = await unitsRepository.findUnitById(id);
  if (!existing) {
    throw new NotFoundError("Unit", id);
  }

  if (input.name && input.name.toLowerCase() !== existing.name.toLowerCase()) {
    const duplicate = await unitsRepository.findUnitByName(input.name, id);
    if (duplicate) {
      throw new ConflictError(`A unit named "${input.name}" already exists`);
    }
  }

  if (input.shortCode && input.shortCode.toLowerCase() !== existing.shortCode.toLowerCase()) {
    const duplicate = await unitsRepository.findUnitByShortCode(input.shortCode, id);
    if (duplicate) {
      throw new ConflictError(`A unit with short code "${input.shortCode}" already exists`);
    }
  }

  const newCategoryId = input.categoryId !== undefined ? input.categoryId : existing.categoryId;
  if (!newCategoryId) {
    throw new BadRequestError("Category is required");
  }

  if (input.categoryId !== undefined && input.categoryId !== existing.categoryId) {
    const category = await unitCategoriesRepository.findUnitCategoryById(input.categoryId);
    if (!category) {
      throw new NotFoundError("Unit Category", input.categoryId);
    }
    if (existing.isBaseUnit) {
      const dependents = await unitsRepository.countUnitsReferencingAsBase(id);
      if (dependents > 0) {
        throw new ConflictError(
          `Cannot change category: ${dependents} unit${dependents === 1 ? "" : "s"} depend on this unit as their base unit.`,
        );
      }
    }
  }

  const newSupportsConversion =
    input.supportsConversion !== undefined ? input.supportsConversion : existing.supportsConversion;
  const newIsBaseUnit = input.isBaseUnit !== undefined ? input.isBaseUnit : existing.isBaseUnit;
  const newBaseUnitId = input.baseUnitId !== undefined ? input.baseUnitId : existing.baseUnitId;
  const newConversionFactor =
    input.conversionFactor !== undefined
      ? input.conversionFactor
      : Number(existing.conversionFactor);

  if (existing.isBaseUnit && !newIsBaseUnit) {
    const dependents = await unitsRepository.countUnitsReferencingAsBase(id);
    if (dependents > 0) {
      throw new ConflictError(
        `Cannot unset base unit: ${dependents} unit${dependents === 1 ? "" : "s"} depend on this unit as their base unit.`,
      );
    }
  }

  const conversion = await resolveConversionFields(
    {
      categoryId: newCategoryId,
      supportsConversion: newSupportsConversion,
      isBaseUnit: newIsBaseUnit,
      baseUnitId: newBaseUnitId,
      conversionFactor: newConversionFactor,
    },
    id,
  );

  const changes: Parameters<typeof unitsRepository.updateUnit>[1] = {
    categoryId: conversion.categoryId,
    supportsConversion: conversion.supportsConversion,
    isBaseUnit: conversion.isBaseUnit,
    baseUnitId: conversion.baseUnitId,
    conversionFactor: String(conversion.conversionFactor),
  };
  if (input.name !== undefined) {
    changes.name = input.name;
  }
  if (input.shortCode !== undefined) {
    changes.shortCode = input.shortCode;
  }
  if (input.description !== undefined) {
    changes.description = input.description ?? null;
  }
  if (input.isActive !== undefined) {
    changes.isActive = input.isActive;
  }
  if (input.isDefault === false) {
    changes.isDefault = false;
  }

  const updated = await unitsRepository.updateUnit(id, changes);
  let result = updated ?? existing;

  if (input.isDefault === true) {
    result = (await unitsRepository.setAsDefault(id)) ?? result;
  }

  const response = await getUnit(result.id);
  dispatchWebhookEvent(UNIT_EVENTS.updated, response);
  return response;
}

export async function deleteUnit(id: string): Promise<void> {
  const existing = await unitsRepository.findUnitById(id);
  if (!existing) {
    throw new NotFoundError("Unit", id);
  }

  if (existing.isDefault) {
    throw new ConflictError("Cannot delete the default unit");
  }

  if (existing.isBaseUnit) {
    const dependents = await unitsRepository.countUnitsReferencingAsBase(id);
    if (dependents > 0) {
      throw new ConflictError(
        `Cannot delete base unit "${existing.name}": ${dependents} unit${dependents === 1 ? "" : "s"} depend on it for conversion.`,
      );
    }
  }

  const productCount = await unitsRepository.countProductsForUnit(id);
  if (productCount > 0) {
    throw new ConflictError("Cannot delete a unit that has products assigned");
  }

  const snapshot = await getUnit(id);
  await unitsRepository.softDeleteUnit(id);
  dispatchWebhookEvent(UNIT_EVENTS.deleted, snapshot);
}

/** Thin wrapper over the reusable conversion service — the API surface future modules call. */
export async function convertUnits(
  input: ConvertUnitInput,
): Promise<{ quantity: number; fromUnitId: string; toUnitId: string }> {
  const quantity = await unitConversionService.convert(
    input.quantity,
    input.fromUnitId,
    input.toUnitId,
  );
  return { quantity, fromUnitId: input.fromUnitId, toUnitId: input.toUnitId };
}
