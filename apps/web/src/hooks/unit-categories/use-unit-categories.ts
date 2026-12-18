import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { UnitCategoryListParams, PaginatedUnitCategories } from "@/types/unit-category";
import { buildUnitCategoryQuery, unitCategoriesKeys } from "./query-keys";

export function useUnitCategories(params: UnitCategoryListParams) {
  return useQuery<PaginatedUnitCategories, ApiError>({
    queryKey: unitCategoriesKeys.list(params),
    queryFn: () =>
      apiClient.get<PaginatedUnitCategories>(
        `/products/unit-categories${buildUnitCategoryQuery(params)}`,
      ),
    placeholderData: keepPreviousData,
  });
}
