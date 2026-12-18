import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { CreatePurchaseReturnPayload, PurchaseReturn } from "@/types/purchase-return";
import { invalidatePurchaseReturnQueries } from "./invalidate";

export function useCreatePurchaseReturn() {
  const queryClient = useQueryClient();

  return useMutation<PurchaseReturn, ApiError, CreatePurchaseReturnPayload>({
    mutationFn: (payload) => apiClient.post<PurchaseReturn>("/purchases/returns", payload),
    onSuccess: (data) => {
      invalidatePurchaseReturnQueries(queryClient, data);
    },
  });
}
