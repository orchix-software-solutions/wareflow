import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { GoodsReceipt } from "@/types/goods-receipt";
import { goodsReceiptsKeys } from "./query-keys";

interface ConfirmGoodsReceiptVars {
  id: string;
  overrideQcFlags?: boolean;
}

export function useConfirmGoodsReceipt() {
  const queryClient = useQueryClient();
  return useMutation<GoodsReceipt, ApiError, ConfirmGoodsReceiptVars>({
    mutationFn: ({ id, overrideQcFlags }) =>
      apiClient.post<GoodsReceipt>(`/purchases/goods-receipts/${id}/confirm`, { overrideQcFlags }),
    onSuccess: (gr) => {
      queryClient.invalidateQueries({ queryKey: goodsReceiptsKeys.lists() });
      queryClient.setQueryData(goodsReceiptsKeys.detail(gr.id), gr);
    },
  });
}
