export type GoodsReceiptStatus = "draft" | "confirmed";

/**
 * One QC measurement captured at goods receipt against a spec field.
 * `expected` is the receiving product's own stored specification value (not a range).
 * `matched` = actual equals expected; `acknowledged` = QC accepted a non-matching reading.
 */
export interface GrItemQc {
  fieldName: string;
  expected: string;
  actual: string;
  matched: boolean;
  acknowledged: boolean;
}

export interface GoodsReceiptItem {
  id: string;
  purchaseOrderItemId: string;
  productId: string;
  productName: string;
  unit: string;
  quantityOrdered: number;
  quantityReceived: number;
  notes: string | null;
  qcData: GrItemQc[] | null;
}

export interface GoodsReceipt {
  id: string;
  grNumber: string;
  status: GoodsReceiptStatus;
  purchaseOrderId: string;
  poNumber: string;
  supplierName: string;
  warehouseId: string;
  warehouseName: string;
  receivedDate: string;
  notes: string | null;
  items: GoodsReceiptItem[];
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GoodsReceiptListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedGoodsReceipts {
  data: GoodsReceipt[];
  meta: GoodsReceiptListMeta;
}

export interface GoodsReceiptListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: GoodsReceiptStatus;
  purchaseOrderId?: string;
  warehouseId?: string;
  dateFrom?: string;
  dateTo?: string;
  sortby?: string;
  order?: "asc" | "desc";
}

export interface GoodsReceiptItemPayload {
  purchaseOrderItemId: string;
  productId: string;
  quantityReceived: number;
  notes?: string | null;
  qcData?: GrItemQc[] | null;
}

export interface CreateGoodsReceiptPayload {
  purchaseOrderId: string;
  warehouseId: string;
  receivedDate: string;
  notes?: string | null;
  items: GoodsReceiptItemPayload[];
}

export interface UpdateGoodsReceiptPayload {
  receivedDate?: string;
  notes?: string | null;
  items?: GoodsReceiptItemPayload[];
}
