import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Role, RolePayload, UpdateRolePayload } from "@/types/roles";
import { usersKeys } from "@/hooks/users/query-keys";
import { rolesKeys } from "./query-keys";

export function useRoles() {
  return useQuery<Role[], ApiError>({
    queryKey: rolesKeys.list(),
    queryFn: () => apiClient.get<Role[]>("/roles"),
  });
}

export function useRole(id: string | undefined) {
  return useQuery<Role, ApiError>({
    queryKey: rolesKeys.detail(id ?? ""),
    queryFn: () => apiClient.get<Role>(`/roles/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateRole() {
  const queryClient = useQueryClient();
  return useMutation<Role, ApiError, RolePayload>({
    mutationFn: (payload) => apiClient.post<Role>("/roles", payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: rolesKeys.all }),
  });
}

export function useUpdateRole(id: string) {
  const queryClient = useQueryClient();
  return useMutation<Role, ApiError, UpdateRolePayload>({
    mutationFn: (payload) => apiClient.patch<Role>(`/roles/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rolesKeys.all });
      queryClient.invalidateQueries({ queryKey: usersKeys.lists() });
    },
  });
}

export function useDeleteRole() {
  const queryClient = useQueryClient();
  return useMutation<null, ApiError, string>({
    mutationFn: (id) => apiClient.delete<null>(`/roles/${id}`),
    onSuccess: (_data, id) => {
      // Drop the deleted role's detail (refetching it would 404), then refresh lists.
      queryClient.removeQueries({ queryKey: rolesKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: rolesKeys.list() });
    },
  });
}
