import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { GoodsReceipt } from "@/types/goods-receipt";
import { goodsReceiptsKeys } from "./query-keys";

export function useGoodsReceipt(id: string) {
  return useQuery<GoodsReceipt, ApiError>({
    queryKey: goodsReceiptsKeys.detail(id),
    queryFn: () => apiClient.get<GoodsReceipt>(`/purchases/goods-receipts/${id}`),
    enabled: !!id,
  });
}

export function fetchGoodsReceipt(id: string): Promise<GoodsReceipt> {
  return apiClient.get<GoodsReceipt>(`/purchases/goods-receipts/${id}`);
}
