import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type {
  CreateUserPayload,
  ManagedUser,
  PaginatedUsers,
  UpdateUserPayload,
  UserListParams,
} from "@/types/users";
import { buildUserQuery, usersKeys } from "./query-keys";

export function useUsers(params: UserListParams) {
  return useQuery<PaginatedUsers, ApiError>({
    queryKey: usersKeys.list(params),
    queryFn: () => apiClient.get<PaginatedUsers>(`/users${buildUserQuery(params)}`),
    placeholderData: keepPreviousData,
  });
}

export function useUser(id: string | undefined) {
  return useQuery<ManagedUser, ApiError>({
    queryKey: usersKeys.detail(id ?? ""),
    queryFn: () => apiClient.get<ManagedUser>(`/users/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation<ManagedUser, ApiError, CreateUserPayload>({
    mutationFn: (payload) => apiClient.post<ManagedUser>("/users", payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersKeys.all }),
  });
}

export function useUpdateUser(id: string) {
  const queryClient = useQueryClient();
  return useMutation<ManagedUser, ApiError, UpdateUserPayload>({
    mutationFn: (payload) => apiClient.patch<ManagedUser>(`/users/${id}`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(usersKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: usersKeys.lists() });
    },
  });
}

export function useResetUserPassword(id: string) {
  return useMutation<unknown, ApiError, { password: string }>({
    mutationFn: (payload) => apiClient.post(`/users/${id}/reset-password`, payload),
  });
}
