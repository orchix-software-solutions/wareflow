import type { PurchaseReturnStatus } from "./purchase-returns.validator";

export interface PurchaseReturnItemResponse {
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

export interface PurchaseReturnResponse {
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
  items: PurchaseReturnItemResponse[];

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
