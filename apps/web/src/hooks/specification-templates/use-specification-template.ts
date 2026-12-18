import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { SpecificationTemplate } from "@/types/specification-template";
import { specificationTemplatesKeys } from "./query-keys";

export function useSpecificationTemplate(id: string | undefined) {
  return useQuery<SpecificationTemplate, ApiError>({
    queryKey: specificationTemplatesKeys.detail(id ?? ""),
    queryFn: () => apiClient.get<SpecificationTemplate>(`/products/specification-templates/${id}`),
    enabled: Boolean(id),
  });
}
