export interface Customer {
  id: string;
  name: string;
  code: string | null;
  company: string | null;
  email: string | null;
  phone: string | null;
  billingAddress: string | null;
  billingCity: string | null;
  billingState: string | null;
  billingCountry: string | null;
  billingPostalCode: string | null;
  shippingAddress: string | null;
  shippingCity: string | null;
  shippingState: string | null;
  shippingCountry: string | null;
  shippingPostalCode: string | null;
  taxId: string | null;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedCustomers {
  data: Customer[];
  meta: { page: number; limit: number; total: number; totalPages: number; hasMore: boolean };
}

export interface CustomerListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: "active" | "inactive";
  sortby?: string;
  order?: "asc" | "desc";
}

export interface CreateCustomerPayload {
  name: string;
  code?: string | null;
  company?: string | null;
  email?: string | null;
  phone?: string | null;
  billingAddress?: string | null;
  billingCity?: string | null;
  billingState?: string | null;
  billingCountry?: string | null;
  billingPostalCode?: string | null;
  shippingAddress?: string | null;
  shippingCity?: string | null;
  shippingState?: string | null;
  shippingCountry?: string | null;
  shippingPostalCode?: string | null;
  taxId?: string | null;
  notes?: string | null;
  isActive?: boolean;
}

export type UpdateCustomerPayload = Partial<CreateCustomerPayload>;
