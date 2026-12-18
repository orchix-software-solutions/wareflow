export type MovementType =
  | "opening_stock"
  | "purchase_receipt"
  | "purchase_return"
  | "sale"
  | "sales_return"
  | "stock_adjustment"
  | "stock_transfer_in"
  | "stock_transfer_out";

export type ReferenceType =
  | "product"
  | "purchase_order"
  | "goods_received"
  | "purchase_return"
  | "sales_order"
  | "stock_adjustment"
  | "stock_transfer";

export interface StockMovementRow {
  id: string;
  movementNumber: string;
  createdAt: string;
  productId: string;
  productName: string;
  productCode: string | null;
  sku: string;
  barcode: string | null;
  imageUrl: string | null;
  warehouseId: string;
  warehouseName: string;
  type: MovementType;
  quantity: number;
  referenceType: ReferenceType;
  referenceId: string | null;
  referenceNumber: string | null;
  userId: string | null;
  userName: string | null;
  note: string | null;
}

export interface StockMovementSummary {
  totalMovements: number;
  incomingStock: number;
  outgoingStock: number;
  todaysMovements: number;
}

export interface StockMovementDetail extends StockMovementRow {
  currentStock: number;
}
