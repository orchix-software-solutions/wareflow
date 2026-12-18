export type PurchaseOrderStatus =
  "draft" | "sent" | "partially_received" | "received" | "cancelled";

export interface PurchaseOrderItem {
  id: string;
  productId: string;
  productName: string;
  description: string | null;
  unit: string;
  quantityOrdered: number;
  quantityReceived: number;
  unitCost: number;
  discountAmount: number;
  taxRate: number;
  lineTotal: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  status: PurchaseOrderStatus;

  supplierId: string;
  supplierName: string;
  supplierContactPerson: string | null;

  warehouseId: string;
  warehouseName: string;

  orderDate: string;
  expectedDate: string | null;
  notes: string | null;

  subtotal: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  total: number;

  items: PurchaseOrderItem[];

  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrderListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedPurchaseOrders {
  data: PurchaseOrder[];
  meta: PurchaseOrderListMeta;
}

export interface PurchaseOrderListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: PurchaseOrderStatus;
  supplierId?: string;
  warehouseId?: string;
  dateFrom?: string;
  dateTo?: string;
  sortby?: string;
  order?: "asc" | "desc";
}

export interface PurchaseOrderItemPayload {
  productId: string;
  description?: string | null;
  quantityOrdered: number;
  unitCost: number;
  discountAmount?: number;
  taxRate?: number;
}

export interface CreatePurchaseOrderPayload {
  supplierId: string;
  warehouseId: string;
  orderDate: string;
  expectedDate?: string | null;
  notes?: string | null;
  shippingAmount?: number;
  items: PurchaseOrderItemPayload[];
}

export interface UpdatePurchaseOrderPayload {
  supplierId?: string;
  warehouseId?: string;
  orderDate?: string;
  expectedDate?: string | null;
  notes?: string | null;
  shippingAmount?: number;
  status?: PurchaseOrderStatus;
  items?: PurchaseOrderItemPayload[];
}

export interface SendPurchaseOrderEmailPayload {
  to?: string;
  subject?: string;
  message?: string;
}

export interface SendPurchaseOrderWhatsAppPayload {
  to?: string;
  message?: string;
}
