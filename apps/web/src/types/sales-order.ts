export type SalesOrderStatus =
  "draft" | "confirmed" | "partially_delivered" | "delivered" | "cancelled";

export interface SalesOrderItem {
  id: string;
  productId: string;
  productName: string;
  description: string | null;
  unit: string;
  quantityOrdered: number;
  quantityDelivered: number;
  unitPrice: number;
  discountAmount: number;
  taxRate: number;
  lineTotal: number;
}

export interface SalesOrder {
  id: string;
  soNumber: string;
  status: SalesOrderStatus;
  customerId: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  customerCompany: string | null;
  warehouseId: string;
  warehouseName: string;
  salesPerson: string | null;
  orderDate: string;
  expectedDeliveryDate: string | null;
  customerReference: string | null;
  internalReference: string | null;
  notes: string | null;
  termsAndConditions: string | null;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  items: SalesOrderItem[];
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SalesOrderSummary {
  total: number;
  draft: number;
  confirmed: number;
  delivered: number;
  totalValue: number;
}

export interface SalesOrderListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedSalesOrders {
  data: SalesOrder[];
  meta: SalesOrderListMeta;
}

export interface SalesOrderListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: SalesOrderStatus;
  customerId?: string;
  warehouseId?: string;
  salesPerson?: string;
  dateFrom?: string;
  dateTo?: string;
  sortby?: string;
  order?: "asc" | "desc";
}

export interface CreateSalesOrderPayload {
  customerId: string;
  warehouseId: string;
  salesPerson?: string | null;
  orderDate: string;
  expectedDeliveryDate?: string | null;
  customerReference?: string | null;
  internalReference?: string | null;
  notes?: string | null;
  termsAndConditions?: string | null;
  items: Array<{
    productId: string;
    description?: string | null;
    quantityOrdered: number;
    unitPrice: number;
    discountAmount: number;
    taxRate: number;
  }>;
}

export interface UpdateSalesOrderPayload {
  customerId?: string;
  warehouseId?: string;
  salesPerson?: string | null;
  orderDate?: string;
  expectedDeliveryDate?: string | null;
  customerReference?: string | null;
  internalReference?: string | null;
  notes?: string | null;
  termsAndConditions?: string | null;
  status?: SalesOrderStatus;
  items?: CreateSalesOrderPayload["items"];
}

export interface SendSalesOrderEmailPayload {
  to?: string;
  subject?: string;
  message?: string;
}

export interface SendSalesOrderWhatsAppPayload {
  to?: string;
  message?: string;
}
