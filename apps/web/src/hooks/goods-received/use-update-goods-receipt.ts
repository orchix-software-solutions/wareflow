import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { GoodsReceipt, UpdateGoodsReceiptPayload } from "@/types/goods-receipt";
import { goodsReceiptsKeys } from "./query-keys";

export function useUpdateGoodsReceipt(id: string) {
  const queryClient = useQueryClient();
  return useMutation<GoodsReceipt, ApiError, UpdateGoodsReceiptPayload>({
    mutationFn: (payload) =>
      apiClient.patch<GoodsReceipt>(`/purchases/goods-receipts/${id}`, payload),
    onSuccess: (gr) => {
      queryClient.invalidateQueries({ queryKey: goodsReceiptsKeys.lists() });
      queryClient.setQueryData(goodsReceiptsKeys.detail(gr.id), gr);
    },
  });
}
