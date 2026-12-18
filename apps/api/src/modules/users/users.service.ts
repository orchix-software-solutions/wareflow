import type { FastifyRequest } from "fastify";
import { sql } from "drizzle-orm";
import { currentOrgId, db } from "@wareflow/db";
import { OWNER_ROLE_NAME } from "@wareflow/shared";
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from "@/core/api-error";
import { hashPassword } from "@/infra";
import { buildPaginationMeta, type PaginationMeta } from "@/types/common";
import * as repo from "./users.repository";
import * as rolesRepo from "@/modules/roles/roles.repository";
import {
  assertSubsetOfActor,
  isOwnerRole,
  permissionsOfRole,
  type Actor,
} from "@/modules/roles/roles.service";
import type {
  CreateUserInput,
  ListUsersQuery,
  ResetPasswordInput,
  UpdateUserInput,
} from "./users.validator";

type UserRow = NonNullable<Awaited<ReturnType<typeof repo.findOrgUser>>>;

export interface UserResponse {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  role: { id: string; name: string; isSystem: boolean };
}

function toResponse(u: UserRow): UserResponse {
  return {
    id: u.id,
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.email,
    isActive: u.isActive,
    lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
    createdAt: u.createdAt.toISOString(),
    role: u.role,
  };
}

/** Caller identity for guard rails: id, permissions (from authenticate), and whether their role is Owner. */
export async function getActor(request: FastifyRequest): Promise<Actor> {
  const userId = request.user!.sub;
  const me = await repo.findOrgUser(userId);
  return {
    id: userId,
    permissions: request.permissions ?? new Set(),
    isOwner: !!me && isOwnerRole(me.role),
  };
}

const isOwnerUser = (u: UserRow) => isOwnerRole(u.role);

/** Guard rails 3, 4, 5: the role must exist in this company, and the actor may hand it out. */
async function resolveAssignableRole(actor: Actor, roleId: string) {
  const role = await rolesRepo.findRoleById(roleId);
  if (!role) throw new BadRequestError("Selected role does not exist");
  if (isOwnerRole(role) && !actor.isOwner)
    throw new ForbiddenError("Only an Owner can assign the Owner role");
  assertSubsetOfActor(actor, await permissionsOfRole(role), "assign a role");
  return role;
}

/**
 * Guard rail 3 + no escalation: only Owners may touch Owner accounts, and nobody may change
 * (edit, deactivate, demote, reset the password of) a user whose role can do more than theirs.
 */
async function assertCanTouch(actor: Actor, target: UserRow) {
  if (isOwnerUser(target) && !actor.isOwner)
    throw new ForbiddenError("Only an Owner can change an Owner account");
  if (target.id === actor.id) return;
  const role = await rolesRepo.findRoleById(target.role.id);
  if (role) assertSubsetOfActor(actor, await permissionsOfRole(role), "change this user");
}

async function mustFind(id: string): Promise<UserRow> {
  const u = await repo.findOrgUser(id);
  if (!u) throw new NotFoundError("User", id);
  return u;
}

export async function listUsersService(
  query: ListUsersQuery,
): Promise<{ data: UserResponse[]; meta: PaginationMeta }> {
  const { rows, total } = await repo.listOrgUsers(query);
  return { data: rows.map(toResponse), meta: buildPaginationMeta(total, query.page, query.limit) };
}

export async function getUserService(id: string): Promise<UserResponse> {
  return toResponse(await mustFind(id));
}

export async function createUserService(
  actor: Actor,
  input: CreateUserInput,
): Promise<UserResponse> {
  await resolveAssignableRole(actor, input.roleId);
  if (await repo.findUserByIdentifier(input.email)) {
    throw new ConflictError("An account with this email already exists");
  }
  const created = await repo.insertOrgUser({
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    username: input.email,
    password: await hashPassword(input.password),
    role: input.roleId,
  });
  return toResponse(await mustFind(created.id));
}

export async function updateUserService(
  actor: Actor,
  id: string,
  input: UpdateUserInput,
): Promise<UserResponse> {
  // Serialise user changes per company, so two Owners can't demote each other at the same time
  // and both pass the "keep one active Owner" check.
  await db.execute(sql`select pg_advisory_xact_lock(hashtext(${currentOrgId()!}))`);
  const target = await mustFind(id);
  await assertCanTouch(actor, target);

  const changingRole = input.roleId !== undefined && input.roleId !== target.role.id;
  const deactivating = input.isActive === false && target.isActive;

  // Guard rail 1
  if (id === actor.id) {
    if (input.isActive === false) throw new ForbiddenError("You can't deactivate your own account");
    if (changingRole) throw new ForbiddenError("You can't change your own role");
  }

  let newRoleIsOwner = isOwnerUser(target);
  if (changingRole) {
    const role = await resolveAssignableRole(actor, input.roleId!);
    newRoleIsOwner = isOwnerRole(role);
  }

  // Guard rail 2: keep at least one active Owner
  if (isOwnerUser(target) && target.isActive && (deactivating || !newRoleIsOwner)) {
    if ((await repo.countActiveOwners(id)) === 0) {
      throw new ConflictError(`A company must keep at least one active ${OWNER_ROLE_NAME}`);
    }
  }

  await repo.updateOrgUser(id, {
    ...(input.firstName !== undefined && { firstName: input.firstName }),
    ...(input.lastName !== undefined && { lastName: input.lastName }),
    ...(changingRole && { role: input.roleId }),
    ...(input.isActive !== undefined && { isActive: input.isActive }),
  });
  return toResponse(await mustFind(id));
}

export async function resetPasswordService(
  actor: Actor,
  id: string,
  input: ResetPasswordInput,
): Promise<void> {
  await assertCanTouch(actor, await mustFind(id));
  await repo.setOrgUserPassword(id, await hashPassword(input.password));
}
