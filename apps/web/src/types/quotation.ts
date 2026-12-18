export type QuotationStatus = "draft" | "sent" | "accepted" | "rejected" | "expired" | "cancelled";

export interface QuotationItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  description: string | null;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountAmount: number;
  taxRate: number;
  lineTotal: number;
}

export interface Quotation {
  id: string;
  quotationNumber: string;
  status: QuotationStatus;
  customerId: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  customerCompany: string | null;
  salesPersonId: string | null;
  salesPersonName: string | null;
  issueDate: string;
  expiryDate: string | null;
  reference: string | null;
  notes: string | null;
  termsAndConditions: string | null;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  items: QuotationItem[];
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuotationSummary {
  totalQuotations: number;
  draft: number;
  sent: number;
  accepted: number;
  totalValue: number;
}

export interface PaginatedQuotations {
  data: Quotation[];
  meta: { page: number; limit: number; total: number; totalPages: number; hasMore: boolean };
  summary: QuotationSummary;
}

export interface QuotationListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: QuotationStatus;
  customerId?: string;
  salesPersonId?: string;
  dateFrom?: string;
  dateTo?: string;
  sortby?: string;
  order?: "asc" | "desc";
}

export interface QuotationItemPayload {
  productId: string;
  sku: string;
  description?: string | null;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountAmount?: number;
  taxRate?: number;
}

export interface CreateQuotationPayload {
  customerId: string;
  salesPersonId?: string | null;
  issueDate: string;
  expiryDate?: string | null;
  reference?: string | null;
  notes?: string | null;
  termsAndConditions?: string | null;
  items: QuotationItemPayload[];
}

export type UpdateQuotationPayload = Partial<CreateQuotationPayload>;

export interface SendQuotationEmailPayload {
  to?: string;
  subject?: string;
  message?: string;
}

export interface SendQuotationWhatsAppPayload {
  to?: string;
  message?: string;
}
