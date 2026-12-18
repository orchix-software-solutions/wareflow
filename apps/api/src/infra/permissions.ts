import type { FastifyReply, FastifyRequest } from "fastify";
import { and, eq } from "drizzle-orm";
import { db, rolePermissions, roles, withOrg } from "@wareflow/db";
import {
  ALL_PERMISSIONS,
  OWNER_ROLE_NAME,
  PERMISSION_AREAS,
  type Permission,
} from "@wareflow/shared";
import { ForbiddenError } from "@/core/api-error";

type Guard = ((request: FastifyRequest, reply: FastifyReply) => Promise<void>) & {
  permission: Permission | "*";
};

/** Permissions of a role in an org. Owner (system role) has every permission. */
export async function loadRolePermissions(orgId: string, roleId: string): Promise<Set<string>> {
  return withOrg(orgId, async () => {
    const [role] = await db
      .select({ name: roles.name, isSystem: roles.isSystem })
      .from(roles)
      .where(eq(roles.id, roleId))
      .limit(1);
    if (!role) return new Set<string>();
    if (role.isSystem && role.name === OWNER_ROLE_NAME) return new Set<string>(ALL_PERMISSIONS);
    const rows = await db
      .select({ permission: rolePermissions.permission })
      .from(rolePermissions)
      .where(and(eq(rolePermissions.roleId, roleId)));
    return new Set(rows.map((r) => r.permission));
  });
}

function describe(permission: Permission): string {
  const [area, action] = permission.split(".") as [string, string];
  const label = PERMISSION_AREAS.find((a) => a.key === area)?.label.toLowerCase() ?? area;
  return `${action} ${label}`;
}

/** preHandler, after `authenticate`: 403 unless the user's role grants `permission`. */
export function requirePermission(permission: Permission): Guard {
  const guard = async (request: FastifyRequest) => {
    if (!request.permissions?.has(permission)) {
      throw new ForbiddenError(`You don't have permission to ${describe(permission)}`);
    }
  };
  return Object.assign(guard, { permission });
}

/** preHandler marker for routes any logged-in user may call (own profile, /auth/me, logout). */
export const anyUser: Guard = Object.assign(async () => {}, { permission: "*" as const });
