export type PurchaseReturnStatus = "draft" | "completed" | "cancelled";

export interface PurchaseReturnItem {
  id: string;
  productId: string;
  productName: string;
  purchaseOrderItemId: string | null;
  goodsReceiptItemId: string | null;
  unit: string;
  quantityReceived: number;
  returnQuantity: number;
  unitCost: number;
  lineTotal: number;
}

export interface PurchaseReturn {
  id: string;
  returnNumber: string;
  status: PurchaseReturnStatus;

  supplierId: string;
  supplierName: string;

  warehouseId: string;
  warehouseName: string;

  purchaseOrderId: string | null;
  poNumber: string | null;
  goodsReceiptId: string | null;
  grNumber: string | null;

  returnDate: string;
  reason: string | null;
  notes: string | null;
  attachmentUrl: string | null;

  subtotal: number;
  total: number;

  itemCount: number;
  items: PurchaseReturnItem[];

  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseReturnSummary {
  totalReturns: number;
  completedCount: number;
  draftCount: number;
  totalReturnValue: number;
}

export interface PurchaseReturnListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedPurchaseReturns {
  data: PurchaseReturn[];
  meta: PurchaseReturnListMeta;
  summary: PurchaseReturnSummary;
}

export interface PurchaseReturnListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: PurchaseReturnStatus;
  supplierId?: string;
  warehouseId?: string;
  dateFrom?: string;
  dateTo?: string;
  sortby?: string;
  order?: "asc" | "desc";
}

export interface PurchaseReturnItemPayload {
  productId: string;
  purchaseOrderItemId?: string;
  goodsReceiptItemId?: string;
  unit: string;
  returnQuantity: number;
  unitCost: number;
}

export interface CreatePurchaseReturnPayload {
  supplierId: string;
  warehouseId: string;
  purchaseOrderId?: string | null;
  goodsReceiptId?: string | null;
  returnDate: string;
  reason?: string | null;
  notes?: string | null;
  items: PurchaseReturnItemPayload[];
}

// PUT is a full replace of header + items, same shape as create (see the backend validator).
export type UpdatePurchaseReturnPayload = CreatePurchaseReturnPayload;

export interface ReturnableQuantity {
  totalReceived: number;
  totalReturned: number;
  remaining: number;
}
