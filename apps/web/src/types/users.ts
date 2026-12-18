export interface UserRoleRef {
  id: string;
  name: string;
  isSystem: boolean;
}

export interface ManagedUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  role: UserRoleRef;
}

export interface PaginatedUsers {
  data: ManagedUser[];
  meta: { page: number; limit: number; total: number; totalPages: number; hasMore: boolean };
}

export interface UserListParams {
  page?: number;
  limit?: number;
  search?: string;
  roleId?: string;
  status?: "active" | "inactive";
}

export interface CreateUserPayload {
  firstName: string;
  lastName: string;
  email: string;
  roleId: string;
  password: string;
}

export interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
  roleId?: string;
  isActive?: boolean;
}
