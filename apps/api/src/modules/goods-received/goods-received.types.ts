import type { GrItemQc } from "@wareflow/db";

export interface GoodsReceiptItemResponse {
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

export interface GoodsReceiptResponse {
  id: string;
  grNumber: string;
  status: string;
  purchaseOrderId: string;
  poNumber: string;
  supplierName: string;
  warehouseId: string;
  warehouseName: string;
  receivedDate: string;
  notes: string | null;
  items: GoodsReceiptItemResponse[];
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
  data: GoodsReceiptResponse[];
  meta: GoodsReceiptListMeta;
}
