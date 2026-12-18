import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { UnitCategory, UpdateUnitCategoryPayload } from "@/types/unit-category";
import { unitCategoriesKeys } from "./query-keys";

export function useUpdateUnitCategory(id: string) {
  const queryClient = useQueryClient();

  return useMutation<UnitCategory, ApiError, UpdateUnitCategoryPayload>({
    mutationFn: (payload) =>
      apiClient.patch<UnitCategory>(`/products/unit-categories/${id}`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(unitCategoriesKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: unitCategoriesKeys.all });
    },
  });
}
