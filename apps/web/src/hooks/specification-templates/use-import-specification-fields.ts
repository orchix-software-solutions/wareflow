import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type {
  ImportSpecificationFieldPayload,
  ImportSpecificationFieldsResult,
} from "@/types/specification-template";
import { specificationTemplatesKeys } from "./query-keys";

export function useImportSpecificationFields(templateId: string) {
  const queryClient = useQueryClient();

  return useMutation<ImportSpecificationFieldsResult, ApiError, ImportSpecificationFieldPayload[]>({
    mutationFn: (fields) =>
      apiClient.post<ImportSpecificationFieldsResult>(
        `/products/specification-templates/${templateId}/fields/import`,
        { fields },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: specificationTemplatesKeys.detail(templateId) });
      queryClient.invalidateQueries({ queryKey: specificationTemplatesKeys.all });
    },
  });
}
