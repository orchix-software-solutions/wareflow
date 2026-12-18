export interface Role {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  userCount: number;
  permissions: string[];
}

export interface RolePayload {
  name: string;
  description?: string | null;
  permissions: string[];
}

export type UpdateRolePayload = Partial<RolePayload>;
