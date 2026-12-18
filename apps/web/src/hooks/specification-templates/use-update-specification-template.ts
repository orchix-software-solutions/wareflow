import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type {
  SpecificationTemplate,
  UpdateSpecificationTemplatePayload,
} from "@/types/specification-template";
import { specificationTemplatesKeys } from "./query-keys";

export function useUpdateSpecificationTemplate(id: string) {
  const queryClient = useQueryClient();

  return useMutation<SpecificationTemplate, ApiError, UpdateSpecificationTemplatePayload>({
    mutationFn: (payload) =>
      apiClient.patch<SpecificationTemplate>(`/products/specification-templates/${id}`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(specificationTemplatesKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: specificationTemplatesKeys.all });
    },
  });
}
