import type { StockMovementsParams } from "@/types/stock-movements";

export const stockMovementsKeys = {
  all: ["stock-movements"] as const,
  list: (params: StockMovementsParams) => [...stockMovementsKeys.all, "list", params] as const,
  detail: (id: string) => [...stockMovementsKeys.all, "detail", id] as const,
};

export function buildStockMovementsQuery(params: StockMovementsParams): string {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.search) sp.set("search", params.search);
  if (params.sort) sp.set("sort", params.sort);
  if (params.order) sp.set("order", params.order);
  if (params.warehouseId) sp.set("warehouseId", params.warehouseId);
  if (params.productId) sp.set("productId", params.productId);
  if (params.type) sp.set("type", params.type);
  if (params.userId) sp.set("userId", params.userId);
  if (params.dateFrom) sp.set("dateFrom", params.dateFrom);
  if (params.dateTo) sp.set("dateTo", params.dateTo);
  const q = sp.toString();
  return q ? `?${q}` : "";
}
