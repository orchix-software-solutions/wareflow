import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Bom } from "@/types/bom";
import { bomKeys } from "./query-keys";

export function useBom(id: string) {
  return useQuery<Bom, ApiError>({
    queryKey: bomKeys.detail(id),
    queryFn: () => apiClient.get<Bom>(`/bom/${id}`),
    enabled: !!id,
  });
}
