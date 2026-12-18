import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { UnitListParams, PaginatedUnits } from "@/types/unit";
import { buildUnitQuery, unitsKeys } from "./query-keys";

export function useUnits(params: UnitListParams) {
  return useQuery<PaginatedUnits, ApiError>({
    queryKey: unitsKeys.list(params),
    queryFn: () => apiClient.get<PaginatedUnits>(`/products/units${buildUnitQuery(params)}`),
    placeholderData: keepPreviousData,
  });
}
