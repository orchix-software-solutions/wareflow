export interface QuotationItemResponse {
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

export interface QuotationResponse {
  id: string;
  quotationNumber: string;
  status: string;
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
  items: QuotationItemResponse[];
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedQuotations {
  data: QuotationResponse[];
  meta: { page: number; limit: number; total: number; totalPages: number; hasMore: boolean };
  summary: {
    totalQuotations: number;
    draft: number;
    sent: number;
    accepted: number;
    totalValue: number;
  };
}
