import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type {
  SpecificationTemplate,
  CreateSpecificationTemplatePayload,
} from "@/types/specification-template";
import { specificationTemplatesKeys } from "./query-keys";

export function useCreateSpecificationTemplate() {
  const queryClient = useQueryClient();

  return useMutation<SpecificationTemplate, ApiError, CreateSpecificationTemplatePayload>({
    mutationFn: (payload) =>
      apiClient.post<SpecificationTemplate>("/products/specification-templates", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: specificationTemplatesKeys.all });
    },
  });
}
