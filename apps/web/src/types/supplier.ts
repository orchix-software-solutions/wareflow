export type SupplierStatus = "active" | "inactive";

export interface SupplierDocument {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  url: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  code: string | null;
  name: string;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  taxId: string | null;
  paymentTerms: string;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postalCode: string | null;
  notes: string | null;
  status: SupplierStatus;
  documents: SupplierDocument[];
  createdAt: string;
  updatedAt: string;
}

export interface SupplierListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedSuppliers {
  data: Supplier[];
  meta: SupplierListMeta;
}

export interface SupplierListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: SupplierStatus;
  paymentTerms?: string;
  sortby?: string;
  order?: "asc" | "desc";
}

export interface CreateSupplierPayload {
  name: string;
  contactPerson?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  taxId?: string | null;
  paymentTerms: string;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postalCode?: string | null;
  notes?: string | null;
  isActive: boolean;
}

export type UpdateSupplierPayload = Partial<CreateSupplierPayload>;
