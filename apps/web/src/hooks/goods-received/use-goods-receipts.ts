import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PaginatedGoodsReceipts, GoodsReceiptListParams } from "@/types/goods-receipt";
import { buildGoodsReceiptQuery, goodsReceiptsKeys } from "./query-keys";

export function useGoodsReceipts(params: GoodsReceiptListParams = {}) {
  return useQuery<PaginatedGoodsReceipts, ApiError>({
    queryKey: goodsReceiptsKeys.list(params),
    queryFn: () =>
      apiClient.get<PaginatedGoodsReceipts>(
        `/purchases/goods-receipts${buildGoodsReceiptQuery(params)}`,
      ),
    placeholderData: keepPreviousData,
  });
}
