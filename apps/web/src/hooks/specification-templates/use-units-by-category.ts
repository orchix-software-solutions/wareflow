import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PaginatedUnits, Unit } from "@/types/unit";

/**
 * Active units belonging to a unit category, for the Default Unit / value-entry
 * dropdowns. Reuses the existing `/products/units?categoryId=` endpoint; only
 * fetches once a category is selected.
 */
export function useUnitsByCategory(categoryId: string | null | undefined) {
  return useQuery<Unit[], ApiError>({
    queryKey: ["units", "by-category", categoryId ?? ""] as const,
    enabled: Boolean(categoryId),
    queryFn: async () => {
      const params = new URLSearchParams({
        categoryId: categoryId as string,
        status: "active",
        limit: "100",
        sort: "name",
        order: "asc",
      });
      const res = await apiClient.get<PaginatedUnits>(`/products/units?${params.toString()}`);
      return res.data;
    },
  });
}
