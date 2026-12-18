export interface StockOverviewRow {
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
  stockStatus: "in_stock" | "low_stock" | "out_of_stock";
  updatedAt: string;
}

export interface StockSummary {
  totalProducts: number;
  totalInventoryQuantity: number;
  totalInventoryValue: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export interface ProductStockDetail {
  product: {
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
  };
  warehouseStock: Array<{
    warehouseId: string;
    warehouseName: string;
    availableStock: number;
    reorderLevel: number;
    inventoryValue: number;
    stockStatus: "in_stock" | "low_stock" | "out_of_stock";
  }>;
  summary: {
    totalStock: number;
    totalInventoryValue: number;
    warehouseCount: number;
  };
}
