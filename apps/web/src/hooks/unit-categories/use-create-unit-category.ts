import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { UnitCategory, CreateUnitCategoryPayload } from "@/types/unit-category";
import { unitCategoriesKeys } from "./query-keys";
import { idConfigKeys } from "@/hooks/id-configurations";

export function useCreateUnitCategory() {
  const queryClient = useQueryClient();

  return useMutation<UnitCategory, ApiError, CreateUnitCategoryPayload>({
    mutationFn: (payload) => apiClient.post<UnitCategory>("/products/unit-categories", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: unitCategoriesKeys.all });
      queryClient.invalidateQueries({ queryKey: idConfigKeys.detail("unit_categories") });
    },
  });
}
