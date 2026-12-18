import type { SpecificationFieldDataType } from "@wareflow/db";

/** A single specification field as exposed to API consumers. */
export interface SpecificationTemplateFieldResponse {
  id: string;
  fieldName: string;
  dataType: SpecificationFieldDataType;
  required: boolean;
  placeholder: string | null;
  defaultValue: string | null;
  dropdownOptions: string[] | null;
  sortOrder: number;
  /** Unit integration + numeric bounds (numeric fields only). IDs only — never unit names. */
  unitCategoryId: string | null;
  defaultUnitId: string | null;
  allowUnitChange: boolean;
  minValue: number | null;
  maxValue: number | null;
}

/** A single row that could not be imported, with the reason it was rejected. */
export interface ImportFieldFailure {
  row: number;
  fieldName: string | null;
  reason: string;
}

/** Result of a partial bulk import: how many succeeded, which rows failed, and the inserted fields. */
export interface ImportSpecificationFieldsResult {
  imported: number;
  failed: ImportFieldFailure[];
  fields: SpecificationTemplateFieldResponse[];
}

/** A specification template as exposed to API consumers. */
export interface SpecificationTemplateResponse {
  id: string;
  name: string;
  description: string | null;
  status: "active" | "inactive";
  itemCategory: string | null;
  totalFields: number;
  fields: SpecificationTemplateFieldResponse[];
  createdAt: string;
  updatedAt: string;
}
