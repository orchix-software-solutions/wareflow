export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export interface StockOverviewItem {
  id: string;
  productId: string;
  productName: string;
  productCode: string | null;
  sku: string;
  barcode: string | null;
  imageUrl: string | null;
  productStatus: "active" | "inactive";
  unitId: string;
  unitName: string;
  warehouseId: string;
  warehouseName: string;
  availableStock: number;
  reorderLevel: number;
  costPrice: number;
  inventoryValue: number;
  stockStatus: StockStatus;
  updatedAt: string;
}

export interface StockOverviewSummary {
  totalProducts: number;
  totalInventoryQuantity: number;
  totalInventoryValue: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export interface StockOverviewListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedStockOverview {
  data: StockOverviewItem[];
  meta: StockOverviewListMeta;
  summary: StockOverviewSummary;
}

export interface StockOverviewParams {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
  order?: "asc" | "desc";
  warehouseId?: string;
  stockStatus?: StockStatus;
  productStatus?: "active" | "inactive";
}

export interface WarehouseStock {
  warehouseId: string;
  warehouseName: string;
  availableStock: number;
  reorderLevel: number;
  inventoryValue: number;
  stockStatus: StockStatus;
}

export interface ProductStockProduct {
  id: string;
  name: string;
  code: string | null;
  sku: string;
  barcode: string | null;
  imageUrl: string | null;
  productStatus: "active" | "inactive";
  unitId: string;
  unitName: string;
  unitSymbol: string | null;
  reorderLevel: number;
  costPrice: number;
  sellingPrice: number;
}

export interface ProductStockSummary {
  totalStock: number;
  totalInventoryValue: number;
  warehouseCount: number;
}

export interface ProductStockDetail {
  product: ProductStockProduct;
  warehouseStock: WarehouseStock[];
  summary: ProductStockSummary;
}
