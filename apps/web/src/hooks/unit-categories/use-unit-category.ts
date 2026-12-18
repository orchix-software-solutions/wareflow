import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { UnitCategory } from "@/types/unit-category";
import { unitCategoriesKeys } from "./query-keys";

export function useUnitCategory(id: string | undefined) {
  return useQuery<UnitCategory, ApiError>({
    queryKey: unitCategoriesKeys.detail(id ?? ""),
    queryFn: () => apiClient.get<UnitCategory>(`/products/unit-categories/${id}`),
    enabled: Boolean(id),
  });
}
