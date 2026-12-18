import type { SalesOrderStatus } from "./sales-orders.validator";

export interface SalesOrderItemResponse {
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

export interface SalesOrderResponse {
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
  items: SalesOrderItemResponse[];
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}
