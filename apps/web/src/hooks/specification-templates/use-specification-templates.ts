import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type {
  SpecificationTemplateListParams,
  PaginatedSpecificationTemplates,
} from "@/types/specification-template";
import { buildSpecificationTemplateQuery, specificationTemplatesKeys } from "./query-keys";

export function useSpecificationTemplates(params: SpecificationTemplateListParams) {
  return useQuery<PaginatedSpecificationTemplates, ApiError>({
    queryKey: specificationTemplatesKeys.list(params),
    queryFn: () =>
      apiClient.get<PaginatedSpecificationTemplates>(
        `/products/specification-templates${buildSpecificationTemplateQuery(params)}`,
      ),
    placeholderData: keepPreviousData,
  });
}
