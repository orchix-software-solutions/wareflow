import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { GoodsReceipt, CreateGoodsReceiptPayload } from "@/types/goods-receipt";
import { goodsReceiptsKeys } from "./query-keys";

export function useCreateGoodsReceipt() {
  const queryClient = useQueryClient();
  return useMutation<GoodsReceipt, ApiError, CreateGoodsReceiptPayload>({
    mutationFn: (payload) => apiClient.post<GoodsReceipt>("/purchases/goods-receipts", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: goodsReceiptsKeys.lists() });
    },
  });
}
