export type BomStatus = "active" | "inactive" | "draft";

export interface BomComponent {
  id: string;
  bomId: string;
  rawMaterialProductId: string;
  rawMaterialProductName: string;
  quantity: number;
  unitId: string;
  unitName: string;
  wastePercentage: number | null;
  notes: string | null;
  sortOrder: number;
}

export interface Bom {
  id: string;
  bomNumber: string | null;
  finishedGoodProductId: string;
  finishedGoodProductName: string;
  finishedGoodProductType: string | null;
  version: string;
  description: string | null;
  status: BomStatus;
  componentCount: number;
  totalQuantity: number;
  components: BomComponent[];
  createdAt: string;
  updatedAt: string;
}

export interface BomListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedBoms {
  data: Bom[];
  meta: BomListMeta;
}

export interface BomListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: BomStatus;
  finishedGoodProductId?: string;
  sortby?: string;
  order?: "asc" | "desc";
}

export interface BomComponentPayload {
  rawMaterialProductId: string;
  quantity: number;
  unitId: string;
  wastePercentage?: number | null;
  notes?: string | null;
  sortOrder?: number;
}

export interface CreateBomPayload {
  finishedGoodProductId: string;
  version: string;
  description?: string | null;
  status: BomStatus;
  components: BomComponentPayload[];
}

export type UpdateBomPayload = Partial<CreateBomPayload>;
