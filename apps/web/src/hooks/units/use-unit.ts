import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Unit } from "@/types/unit";
import { unitsKeys } from "./query-keys";

export function useUnit(id: string | undefined) {
  return useQuery<Unit, ApiError>({
    queryKey: unitsKeys.detail(id ?? ""),
    queryFn: () => apiClient.get<Unit>(`/products/units/${id}`),
    enabled: Boolean(id),
  });
}
