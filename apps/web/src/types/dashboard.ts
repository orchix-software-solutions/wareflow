export interface DashboardKpi {
  value: number;
  /** Percent change vs the preceding window of equal length; null when there is no baseline. */
  changePct: number | null;
  orderCount: number;
  /** One point per day in the range, for the tile sparkline. */
  spark: number[];
}

export interface StockStatusBucket {
  productCount: number;
  units: number;
}

export interface DashboardStockStatus {
  inStock: StockStatusBucket;
  lowStock: StockStatusBucket;
  outOfStock: StockStatusBucket;
  totalUnits: number;
}

export interface DashboardMonth {
  month: string;
  label: string;
  sales: number;
  purchases: number;
}

export interface DashboardPipelineRow {
  status: string;
  count: number;
  value: number;
}

export interface DashboardTopProduct {
  productId: string;
  name: string;
  sku: string;
  imageUrl: string | null;
  quantity: number;
  value: number;
}

export interface DashboardLowStockRow {
  productId: string;
  name: string;
  sku: string;
  imageUrl: string | null;
  onHand: number;
  reorderLevel: number;
}

export interface DashboardMovement {
  id: string;
  movementNumber: string;
  type: string;
  direction: "in" | "out";
  quantity: number;
  productName: string | null;
  warehouseName: string | null;
  referenceNumber: string | null;
  createdAt: string;
}

export interface DashboardOverview {
  range: { from: string; to: string; days: number };
  sales: DashboardKpi;
  purchases: DashboardKpi;
  openSalesOrders: { count: number; overdue: number };
  lowStock: { count: number; critical: number };
  stockStatus: DashboardStockStatus;
  trendMonths: number;
  monthly: DashboardMonth[];
  pipeline: DashboardPipelineRow[];
  topProducts: DashboardTopProduct[];
  lowStockItems: DashboardLowStockRow[];
  recentMovements: DashboardMovement[];
}

export interface DashboardParams {
  from?: string;
  to?: string;
  months?: number;
}
