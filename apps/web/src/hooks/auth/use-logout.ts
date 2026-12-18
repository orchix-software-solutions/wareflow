import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, ApiError } from "@/services/api-client";
import { useAuthStore } from "@/store/use-auth-store";
import { clearTenantCaches } from "@/lib/settings-cache";

export function useLogout() {
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const queryClient = useQueryClient();

  return useMutation<null, ApiError, void>({
    mutationFn: () => apiClient.post<null>("/auth/logout"),
    onSettled: () => {
      clearAuth();
      // Cached queries carry no org in their keys: drop them all on sign-out.
      queryClient.clear();
      clearTenantCaches();
    },
  });
}
