import type { PurchaseOrderStatus } from "./purchase-orders.validator";

export interface PurchaseOrderItemResponse {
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

export interface PurchaseOrderResponse {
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

  items: PurchaseOrderItemResponse[];

  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}
