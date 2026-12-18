import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PaginatedBoms, BomListParams } from "@/types/bom";
import { buildBomQuery, bomKeys } from "./query-keys";

export function useBoms(params: BomListParams) {
  return useQuery<PaginatedBoms, ApiError>({
    queryKey: bomKeys.list(params),
    queryFn: () => apiClient.get<PaginatedBoms>(`/bom${buildBomQuery(params)}`),
    placeholderData: keepPreviousData,
  });
}
