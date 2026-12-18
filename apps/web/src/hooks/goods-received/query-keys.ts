import type { GoodsReceiptListParams } from "@/types/goods-receipt";

export const goodsReceiptsKeys = {
  all: ["goods-receipts"] as const,
  lists: () => [...goodsReceiptsKeys.all, "list"] as const,
  list: (params: GoodsReceiptListParams) => [...goodsReceiptsKeys.lists(), params] as const,
  detail: (id: string) => [...goodsReceiptsKeys.all, "detail", id] as const,
};

export function buildGoodsReceiptQuery(params: GoodsReceiptListParams): string {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.status) searchParams.set("status", params.status);
  if (params.purchaseOrderId) searchParams.set("purchaseOrderId", params.purchaseOrderId);
  if (params.warehouseId) searchParams.set("warehouseId", params.warehouseId);
  if (params.dateFrom) searchParams.set("dateFrom", params.dateFrom);
  if (params.dateTo) searchParams.set("dateTo", params.dateTo);
  if (params.sortby) searchParams.set("sort", params.sortby);
  if (params.order) searchParams.set("order", params.order);
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}
