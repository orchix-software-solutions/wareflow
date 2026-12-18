import { ALL_PERMISSIONS, OWNER_ROLE_NAME, isPermission } from "@wareflow/shared";
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from "@/core/api-error";
import type { Role } from "@wareflow/db";
import * as repo from "./roles.repository";
import type { CreateRoleInput, UpdateRoleInput } from "./roles.validator";

/** The caller, as the guard rails need it. */
export interface Actor {
  id: string;
  permissions: Set<string>;
  isOwner: boolean;
}

export interface RoleResponse {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  userCount: number;
  permissions: string[];
}

export const isOwnerRole = (r: Pick<Role, "isSystem" | "name">) =>
  r.isSystem && r.name === OWNER_ROLE_NAME;

/** Guard rail 4: every permission must be one the actor holds (Owners hold all). */
export function assertSubsetOfActor(
  actor: Actor,
  permissions: readonly string[],
  what: string,
): void {
  if (actor.isOwner) return;
  const extra = permissions.filter((p) => !actor.permissions.has(p));
  if (extra.length) {
    throw new ForbiddenError(
      `You can't ${what} with permissions you don't have yourself (${extra.join(", ")})`,
    );
  }
}

/** Effective permissions of a role: Owner = everything. */
export async function permissionsOfRole(role: Role): Promise<string[]> {
  if (isOwnerRole(role)) return [...ALL_PERMISSIONS];
  return (await repo.permissionsByRole([role.id])).get(role.id) ?? [];
}

function validatePermissions(input: string[]): string[] {
  const unknown = input.filter((p) => !isPermission(p));
  if (unknown.length) throw new BadRequestError(`Unknown permissions: ${unknown.join(", ")}`);
  return [...new Set(input)];
}

async function toResponses(list: Role[]): Promise<RoleResponse[]> {
  const [perms, counts] = await Promise.all([
    repo.permissionsByRole(list.map((r) => r.id)),
    repo.userCountsByRole(),
  ]);
  return list.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description ?? null,
    isSystem: r.isSystem,
    userCount: counts.get(r.id) ?? 0,
    permissions: isOwnerRole(r) ? [...ALL_PERMISSIONS] : (perms.get(r.id) ?? []).sort(),
  }));
}

export async function listRolesService(): Promise<RoleResponse[]> {
  const out = await toResponses(await repo.listAllRoles());
  return out.sort((a, b) => Number(isOwnerName(b)) - Number(isOwnerName(a)));
}
const isOwnerName = (r: RoleResponse) => r.isSystem && r.name === OWNER_ROLE_NAME;

async function mustFind(id: string): Promise<Role> {
  const role = await repo.findRoleById(id);
  if (!role) throw new NotFoundError("Role", id);
  return role;
}

export async function getRoleService(id: string): Promise<RoleResponse> {
  return (await toResponses([await mustFind(id)]))[0]!;
}

export async function createRoleService(
  actor: Actor,
  input: CreateRoleInput,
): Promise<RoleResponse> {
  const permissions = validatePermissions(input.permissions);
  assertSubsetOfActor(actor, permissions, "create a role");
  if (await repo.findRoleNameConflict(input.name)) {
    throw new ConflictError("A role with this name already exists");
  }
  const role = await repo.createRole({
    name: input.name,
    description: input.description ?? null,
    isSystem: false,
  });
  await repo.replaceRolePermissions(role!.id, permissions);
  return getRoleService(role!.id);
}

export async function updateRoleService(
  actor: Actor,
  id: string,
  input: UpdateRoleInput,
): Promise<RoleResponse> {
  const role = await mustFind(id);
  if (role.isSystem) throw new ForbiddenError("The Owner role can't be edited");
  // Can't rewrite a role that can do more than you (e.g. strip the Admin role).
  assertSubsetOfActor(actor, await permissionsOfRole(role), "edit this role");
  const permissions = input.permissions && validatePermissions(input.permissions);
  if (permissions) assertSubsetOfActor(actor, permissions, "edit a role");
  if (input.name !== undefined && (await repo.findRoleNameConflict(input.name, id))) {
    throw new ConflictError("A role with this name already exists");
  }
  const data: { name?: string; description?: string | null } = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.description !== undefined) data.description = input.description;
  await repo.updateRoleRecord(id, data);
  if (permissions) await repo.replaceRolePermissions(id, permissions);
  return getRoleService(id);
}

export async function deleteRoleService(actor: Actor, id: string): Promise<void> {
  const role = await mustFind(id);
  if (role.isSystem) throw new ForbiddenError("The Owner role can't be deleted");
  assertSubsetOfActor(actor, await permissionsOfRole(role), "delete this role");
  if ((await repo.countUsersWithRole(id)) > 0) {
    throw new ConflictError("This role is assigned to users. Reassign them before deleting it");
  }
  await repo.deleteRoleRecord(id);
}
