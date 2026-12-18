import type { StockOverviewParams } from "@/types/inventory";

export const inventoryKeys = {
  all: ["inventory"] as const,
  stockOverview: () => [...inventoryKeys.all, "stock-overview"] as const,
  stockOverviewList: (params: StockOverviewParams) =>
    [...inventoryKeys.stockOverview(), "list", params] as const,
  stockOverviewDetail: (productId: string) =>
    [...inventoryKeys.stockOverview(), "detail", productId] as const,
};

export function buildStockOverviewQuery(params: StockOverviewParams): string {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.search) sp.set("search", params.search);
  if (params.sort) sp.set("sort", params.sort);
  if (params.order) sp.set("order", params.order);
  if (params.warehouseId) sp.set("warehouseId", params.warehouseId);
  if (params.stockStatus) sp.set("stockStatus", params.stockStatus);
  if (params.productStatus) sp.set("productStatus", params.productStatus);
  const q = sp.toString();
  return q ? `?${q}` : "";
}
