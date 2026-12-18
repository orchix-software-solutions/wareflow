import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Bom, CreateBomPayload } from "@/types/bom";
import { bomKeys } from "./query-keys";
import { idConfigKeys } from "@/hooks/id-configurations";

export function useCreateBom() {
  const queryClient = useQueryClient();

  return useMutation<Bom, ApiError, CreateBomPayload>({
    mutationFn: (payload) => apiClient.post<Bom>("/bom", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bomKeys.all });
      queryClient.invalidateQueries({ queryKey: idConfigKeys.detail("bom") });
    },
  });
}
