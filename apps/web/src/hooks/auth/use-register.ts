import { useMutation, useQueryClient } from "@tanstack/react-query";
import { clearTenantCaches } from "@/lib/settings-cache";
import { apiClient, ApiError } from "@/services/api-client";
import { useAuthStore } from "@/store/use-auth-store";
import type { LoginResponse, RegisterPayload } from "@/types/auth";

export function useRegister() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const queryClient = useQueryClient();

  return useMutation<LoginResponse, ApiError, RegisterPayload>({
    mutationFn: (payload) => apiClient.post<LoginResponse>("/auth/register", payload),
    onSuccess: (data) => {
      // A different organization may have used this tab: start from a clean cache.
      queryClient.clear();
      clearTenantCaches();
      setAuth(data);
    },
  });
}
