import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import { specificationTemplatesKeys } from "./query-keys";

export function useDeleteSpecificationTemplate() {
  const queryClient = useQueryClient();

  return useMutation<null, ApiError, string>({
    mutationFn: (id) => apiClient.delete<null>(`/products/specification-templates/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: specificationTemplatesKeys.all });
    },
  });
}
