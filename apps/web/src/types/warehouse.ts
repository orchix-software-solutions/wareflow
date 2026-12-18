export type WarehouseStatus = "active" | "inactive";

export interface Warehouse {
  id: string;
  code: string | null;
  name: string;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postalCode: string | null;
  status: WarehouseStatus;
  productsCount: number;
  totalStock: number;
  createdAt: string;
  updatedAt: string;
}

export interface WarehouseListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedWarehouses {
  data: Warehouse[];
  meta: WarehouseListMeta;
}

export interface WarehouseListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: WarehouseStatus;
  sortby?: string;
  order?: "asc" | "desc";
}

export interface CreateWarehousePayload {
  name: string;
  contactPerson?: string | null;
  email?: string | null;
  phone?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postalCode?: string | null;
  isActive: boolean;
}

export type UpdateWarehousePayload = Partial<CreateWarehousePayload>;
