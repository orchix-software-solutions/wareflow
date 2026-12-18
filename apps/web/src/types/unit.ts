export type UnitStatus = "active" | "inactive";

export interface Unit {
  id: string;
  code: string | null;
  name: string;
  shortCode: string;
  description: string | null;
  isDefault: boolean;
  status: UnitStatus;

  categoryId: string | null;
  categoryName: string | null;
  supportsConversion: boolean;
  isBaseUnit: boolean;
  baseUnitId: string | null;
  baseUnitName: string | null;
  baseUnitShortCode: string | null;
  conversionFactor: number;

  createdBy: string | null;
  createdByName: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface UnitListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedUnits {
  data: Unit[];
  meta: UnitListMeta;
}

export interface UnitListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: UnitStatus;
  categoryId?: string;
  sortby?: string;
  order?: "asc" | "desc";
}

export interface CreateUnitPayload {
  name: string;
  shortCode: string;
  description?: string | null;
  isDefault?: boolean;
  isActive: boolean;
  categoryId: string;
  supportsConversion?: boolean;
  isBaseUnit?: boolean;
  baseUnitId?: string | null;
  conversionFactor?: number;
}

export type UpdateUnitPayload = Partial<CreateUnitPayload>;

export interface ConvertUnitPayload {
  quantity: number;
  fromUnitId: string;
  toUnitId: string;
}

export interface ConvertUnitResult {
  quantity: number;
  fromUnitId: string;
  toUnitId: string;
}
