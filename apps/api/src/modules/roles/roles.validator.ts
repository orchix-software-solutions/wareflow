import { z } from "zod";

export const roleIdParamSchema = z.object({ id: z.string().uuid("Invalid role id") });

const permissions = z.array(z.string()).max(500);

export const createRoleSchema = z.object({
  name: z.string().trim().min(1, "Role name is required").max(100),
  description: z.string().trim().max(500).nullable().optional(),
  permissions,
});

export const updateRoleSchema = z.object({
  name: z.string().trim().min(1, "Role name is required").max(100).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  permissions: permissions.optional(),
});

export type RoleIdParam = z.infer<typeof roleIdParamSchema>;
export type CreateRoleInput = z.infer<typeof createRoleSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
