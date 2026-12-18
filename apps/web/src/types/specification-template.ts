export type SpecificationTemplateStatus = "active" | "inactive";

export type SpecificationFieldDataType =
  "text" | "number" | "decimal" | "dropdown" | "boolean" | "date";

export interface SpecificationTemplateField {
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

export interface SpecificationTemplate {
  id: string;
  name: string;
  description: string | null;
  status: SpecificationTemplateStatus;
  /** Item module this template applies to; null = applies to any module. */
  itemCategory: import("./product").ItemCategory | null;
  totalFields: number;
  fields: SpecificationTemplateField[];
  createdAt: string;
  updatedAt: string;
}

export interface SpecificationTemplateListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedSpecificationTemplates {
  data: SpecificationTemplate[];
  meta: SpecificationTemplateListMeta;
}

export interface SpecificationTemplateListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: SpecificationTemplateStatus;
  itemCategory?: import("./product").ItemCategory;
  sortby?: string;
  order?: "asc" | "desc";
}

export interface SpecificationFieldPayload {
  fieldName: string;
  dataType: SpecificationFieldDataType;
  required: boolean;
  placeholder?: string | null;
  defaultValue?: string | null;
  dropdownOptions?: string[];
  sortOrder: number;
  unitCategoryId?: string | null;
  defaultUnitId?: string | null;
  allowUnitChange?: boolean;
  minValue?: number | null;
  maxValue?: number | null;
}

export interface CreateSpecificationTemplatePayload {
  name: string;
  description?: string | null;
  isActive: boolean;
  itemCategory?: import("./product").ItemCategory | null;
  fields: SpecificationFieldPayload[];
}

export type UpdateSpecificationTemplatePayload = Partial<CreateSpecificationTemplatePayload>;

/** Bulk-import payload for a single field. `sortOrder` is optional — the server assigns it when omitted. */
export interface ImportSpecificationFieldPayload {
  fieldName: string;
  dataType: SpecificationFieldDataType;
  required: boolean;
  placeholder?: string | null;
  defaultValue?: string | null;
  dropdownOptions?: string[];
  sortOrder?: number;
  unitCategoryId?: string | null;
  defaultUnitId?: string | null;
  allowUnitChange?: boolean;
  minValue?: number | null;
  maxValue?: number | null;
}

export interface ImportSpecificationFieldFailure {
  row: number;
  fieldName: string | null;
  reason: string;
}

export interface ImportSpecificationFieldsResult {
  imported: number;
  failed: ImportSpecificationFieldFailure[];
  fields: SpecificationTemplateField[];
}
