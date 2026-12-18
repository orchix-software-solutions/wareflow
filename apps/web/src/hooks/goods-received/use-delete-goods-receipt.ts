import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import { goodsReceiptsKeys } from "./query-keys";

export function useDeleteGoodsReceipt() {
  const queryClient = useQueryClient();
  return useMutation<unknown, ApiError, string>({
    mutationFn: (id) => apiClient.delete(`/purchases/goods-receipts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: goodsReceiptsKeys.lists() });
    },
  });
}
