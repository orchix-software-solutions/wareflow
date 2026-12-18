import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import { purchaseReturnsKeys } from "./query-keys";

export function useDeletePurchaseReturn() {
  const queryClient = useQueryClient();

  return useMutation<null, ApiError, string>({
    mutationFn: (id) => apiClient.delete<null>(`/purchases/returns/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseReturnsKeys.all });
    },
  });
}
