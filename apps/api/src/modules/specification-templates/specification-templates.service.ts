import { ConflictError, NotFoundError, UnprocessableError } from "@/core";
import { buildPaginationMeta, type PaginationMeta } from "@/types/common";
import { findUnitById } from "@/modules/units/units.repository";
import { findUnitCategoryById } from "@/modules/unit-categories/unit-categories.repository";
import type {
  SpecificationFieldDataType,
  SpecificationTemplate,
  SpecificationTemplateField,
} from "@wareflow/db";
import type {
  ImportFieldFailure,
  ImportSpecificationFieldsResult,
  SpecificationTemplateResponse,
  SpecificationTemplateFieldResponse,
} from "./specification-templates.types";
import type {
  CreateSpecificationTemplateInput,
  ImportSpecificationFieldsInput,
  ListSpecificationTemplatesQuery,
  SpecificationFieldInput,
  UpdateSpecificationTemplateInput,
} from "./specification-templates.validator";
import { SPEC_FIELD_DATA_TYPES } from "./specification-templates.validator";
import * as repository from "./specification-templates.repository";

function toFieldResponse(field: SpecificationTemplateField): SpecificationTemplateFieldResponse {
  return {
    id: field.id,
    fieldName: field.fieldName,
    dataType: field.dataType,
    required: field.required,
    placeholder: field.placeholder,
    defaultValue: field.defaultValue,
    dropdownOptions: field.dropdownOptions ?? null,
    sortOrder: field.sortOrder,
    unitCategoryId: field.unitCategoryId ?? null,
    defaultUnitId: field.defaultUnitId ?? null,
    allowUnitChange: field.allowUnitChange,
    minValue: field.minValue != null ? Number(field.minValue) : null,
    maxValue: field.maxValue != null ? Number(field.maxValue) : null,
  };
}

/**
 * Validates a field's unit config against the Units module. Returns a human
 * error reason, or null when valid. Reused by create/update (throws) and
 * import (per-row failure).
 */
async function checkFieldUnits(field: {
  unitCategoryId?: string | null;
  defaultUnitId?: string | null;
}): Promise<string | null> {
  if (field.unitCategoryId) {
    const category = await findUnitCategoryById(field.unitCategoryId);
    if (!category) return "Unit category does not exist";
  }
  if (field.defaultUnitId) {
    const unit = await findUnitById(field.defaultUnitId);
    if (!unit) return "Default unit does not exist";
    if (field.unitCategoryId && unit.categoryId !== field.unitCategoryId) {
      return "Default unit does not belong to the selected unit category";
    }
  }
  return null;
}

/** Throws UnprocessableError if any field's unit config is invalid. Used by create/update. */
async function assertFieldUnitsValid(fields: SpecificationFieldInput[]): Promise<void> {
  for (const field of fields) {
    const reason = await checkFieldUnits(field);
    if (reason) throw new UnprocessableError(`Field "${field.fieldName}": ${reason}`);
  }
}

function toResponse(
  template: SpecificationTemplate,
  fields: SpecificationTemplateField[],
  totalFields?: number,
): SpecificationTemplateResponse {
  return {
    id: template.id,
    name: template.name,
    description: template.description,
    status: template.isActive ? "active" : "inactive",
    itemCategory: template.itemCategory ?? null,
    totalFields: totalFields ?? fields.length,
    fields: fields.map(toFieldResponse),
    createdAt: template.createdAt.toISOString(),
    updatedAt: template.updatedAt.toISOString(),
  };
}

/** Maps validated field input to the DB insert shape (drops undefineds to null / defaults). */
function toFieldInsert(field: SpecificationFieldInput, index: number) {
  // Unit config is only meaningful for numeric fields; null it out otherwise.
  const isNumeric = field.dataType === "number" || field.dataType === "decimal";
  return {
    fieldName: field.fieldName,
    dataType: field.dataType,
    required: field.required ?? false,
    placeholder: field.placeholder ?? null,
    defaultValue: field.defaultValue ?? null,
    dropdownOptions: field.dataType === "dropdown" ? (field.dropdownOptions ?? []) : null,
    sortOrder: field.sortOrder ?? index,
    unitCategoryId: isNumeric ? (field.unitCategoryId ?? null) : null,
    defaultUnitId: isNumeric ? (field.defaultUnitId ?? null) : null,
    allowUnitChange: field.allowUnitChange ?? true,
    // numeric column expects a string; null out for non-numeric fields.
    minValue: isNumeric && field.minValue != null ? String(field.minValue) : null,
    maxValue: isNumeric && field.maxValue != null ? String(field.maxValue) : null,
  };
}

export async function listTemplates(
  query: ListSpecificationTemplatesQuery,
): Promise<{ data: SpecificationTemplateResponse[]; meta: PaginationMeta }> {
  const { rows, total } = await repository.listTemplates({
    page: query.page,
    limit: query.limit,
    search: query.search,
    status: query.status,
    itemCategory: query.itemCategory,
    sort: query.sort,
    order: query.order,
  });

  return {
    data: rows.map((row) => toResponse(row, [], row.totalFields)),
    meta: buildPaginationMeta(total, query.page, query.limit),
  };
}

export async function getTemplate(id: string): Promise<SpecificationTemplateResponse> {
  const template = await repository.findTemplateById(id);
  if (!template) {
    throw new NotFoundError("Specification template", id);
  }
  return toResponse(template, template.fields);
}

export async function createTemplate(
  input: CreateSpecificationTemplateInput,
): Promise<SpecificationTemplateResponse> {
  const existing = await repository.findTemplateByName(input.name);
  if (existing) {
    throw new ConflictError(`A specification template named "${input.name}" already exists`);
  }

  await assertFieldUnitsValid(input.fields);

  const created = await repository.createTemplate(
    {
      name: input.name,
      description: input.description ?? null,
      isActive: input.isActive ?? true,
      itemCategory: input.itemCategory ?? null,
    },
    input.fields.map(toFieldInsert),
  );

  return toResponse(created, created.fields);
}

export async function updateTemplate(
  id: string,
  input: UpdateSpecificationTemplateInput,
): Promise<SpecificationTemplateResponse> {
  const existing = await repository.findTemplateById(id);
  if (!existing) {
    throw new NotFoundError("Specification template", id);
  }

  if (input.name && input.name.toLowerCase() !== existing.name.toLowerCase()) {
    const duplicate = await repository.findTemplateByName(input.name, id);
    if (duplicate) {
      throw new ConflictError(`A specification template named "${input.name}" already exists`);
    }
  }

  if (input.fields) {
    await assertFieldUnitsValid(input.fields);
  }

  const changes: Partial<{
    name: string;
    description: string | null;
    isActive: boolean;
    itemCategory: (typeof existing)["itemCategory"];
  }> = {};
  if (input.name !== undefined) changes.name = input.name;
  if (input.description !== undefined) changes.description = input.description ?? null;
  if (input.isActive !== undefined) changes.isActive = input.isActive;
  if (input.itemCategory !== undefined) changes.itemCategory = input.itemCategory ?? null;

  const fields = input.fields?.map(toFieldInsert);

  const updated = await repository.updateTemplate(id, changes, fields);
  const result = updated ?? { ...existing, fields: existing.fields };

  return toResponse(result, result.fields);
}

export async function importFields(
  templateId: string,
  input: ImportSpecificationFieldsInput,
): Promise<ImportSpecificationFieldsResult> {
  const template = await repository.findTemplateById(templateId);
  if (!template) {
    throw new NotFoundError("Specification template", templateId);
  }

  // Lowercased names already taken (existing + accepted rows), so later duplicates fail.
  const takenNames = new Set(template.fields.map((f) => f.fieldName.toLowerCase()));

  const failed: ImportFieldFailure[] = [];
  const valid: SpecificationFieldInput[] = [];

  for (const [index, field] of input.fields.entries()) {
    const row = index + 1;
    const fieldName = field.fieldName.trim();
    const dataType = field.dataType.trim().toLowerCase();

    let reason: string | null = null;
    if (!fieldName) {
      reason = "Missing Field Name";
    } else if (takenNames.has(fieldName.toLowerCase())) {
      reason = "Duplicate Field Name";
    } else if (!dataType) {
      reason = "Missing Data Type";
    } else if (!(SPEC_FIELD_DATA_TYPES as readonly string[]).includes(dataType)) {
      reason = "Invalid Data Type";
    } else if (
      dataType === "dropdown" &&
      (!field.dropdownOptions || field.dropdownOptions.length === 0)
    ) {
      reason = "Dropdown has no options";
    } else {
      // Unit category / default unit must exist in the Units module and match.
      reason = await checkFieldUnits(field);
    }

    if (reason) {
      failed.push({ row, fieldName: fieldName || null, reason });
      continue;
    }

    takenNames.add(fieldName.toLowerCase());
    valid.push({ ...field, fieldName, dataType: dataType as SpecificationFieldDataType });
  }

  let nextSort = (await repository.getMaxSortOrder(templateId)) + 1;
  const inserts = valid.map((field) => {
    const hasSort = field.sortOrder !== undefined && field.sortOrder >= 0;
    const sortOrder = hasSort ? field.sortOrder! : nextSort++;
    return toFieldInsert({ ...field, sortOrder }, sortOrder);
  });

  const insertedFields = await repository.bulkInsertFields(templateId, inserts);

  return {
    imported: insertedFields.length,
    failed,
    fields: insertedFields.map(toFieldResponse),
  };
}

export async function deleteTemplate(id: string): Promise<void> {
  const existing = await repository.findTemplateById(id);
  if (!existing) {
    throw new NotFoundError("Specification template", id);
  }
  await repository.softDeleteTemplate(id);
}
