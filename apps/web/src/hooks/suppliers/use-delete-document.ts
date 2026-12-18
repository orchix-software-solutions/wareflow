import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import { suppliersKeys } from "./query-keys";

export function useDeleteDocument(supplierId: string) {
  const queryClient = useQueryClient();

  return useMutation<null, ApiError, string>({
    mutationFn: (documentId) =>
      apiClient.delete<null>(`/purchases/suppliers/${supplierId}/documents/${documentId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: suppliersKeys.detail(supplierId) });
    },
  });
}
