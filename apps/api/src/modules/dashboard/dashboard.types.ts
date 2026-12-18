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

export interface DashboardOverview {
  range: { from: string; to: string; days: number };
  sales: DashboardKpi;
  purchases: DashboardKpi;
  openSalesOrders: { count: number; overdue: number };
  lowStock: { count: number; critical: number };
  stockStatus: {
    inStock: StockStatusBucket;
    lowStock: StockStatusBucket;
    outOfStock: StockStatusBucket;
    totalUnits: number;
  };
  trendMonths: number;
  monthly: Array<{ month: string; label: string; sales: number; purchases: number }>;
  pipeline: Array<{ status: string; count: number; value: number }>;
  topProducts: Array<{
    productId: string;
    name: string;
    sku: string;
    imageUrl: string | null;
    quantity: number;
    value: number;
  }>;
  lowStockItems: Array<{
    productId: string;
    name: string;
    sku: string;
    imageUrl: string | null;
    onHand: number;
    reorderLevel: number;
  }>;
  recentMovements: Array<{
    id: string;
    movementNumber: string;
    type: string;
    direction: "in" | "out";
    quantity: number;
    productName: string | null;
    warehouseName: string | null;
    referenceNumber: string | null;
    createdAt: string;
  }>;
}
