export type UnitCategoryStatus = "active" | "inactive";

export interface UnitCategory {
  id: string;
  code: string | null;
  name: string;
  description: string | null;
  status: UnitCategoryStatus;
  unitsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface UnitCategoryListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedUnitCategories {
  data: UnitCategory[];
  meta: UnitCategoryListMeta;
}

export interface UnitCategoryListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: UnitCategoryStatus;
  sortby?: string;
  order?: "asc" | "desc";
}

export interface CreateUnitCategoryPayload {
  name: string;
  description?: string | null;
  isActive: boolean;
}

export type UpdateUnitCategoryPayload = Partial<CreateUnitCategoryPayload>;
