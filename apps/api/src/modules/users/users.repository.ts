import { eq, or } from "drizzle-orm";
import { db, users, type NewUser } from "@wareflow/db";

/** No role join: roles is tenant-scoped (RLS), and login looks users up before any tenant is set. */
export async function findUserByIdentifier(identifier: string) {
  return db.query.users.findFirst({
    where: or(eq(users.username, identifier), eq(users.email, identifier.toLowerCase())),
  });
}

export async function findUserById(id: string) {
  return db.query.users.findFirst({
    where: eq(users.id, id),
    with: { role: true },
  });
}

export async function createUser(data: NewUser) {
  const [user] = await db.insert(users).values(data).returning();
  return user;
}

export async function updateUserPassword(id: string, passwordHash: string) {
  const [user] = await db
    .update(users)
    .set({ password: passwordHash, passwordChangedAt: new Date(), updatedAt: new Date() })
    .where(eq(users.id, id))
    .returning();
  return user;
}

export async function updateUserLastLogin(id: string) {
  const [user] = await db
    .update(users)
    .set({ lastLoginAt: new Date(), updatedAt: new Date() })
    .where(eq(users.id, id))
    .returning();
  return user;
}

// --- RBAC admin additions. users has NO RLS: every query below filters by organization. ---
import { and, count, desc, ilike, ne } from "drizzle-orm";
import { currentOrgId, roles } from "@wareflow/db";

const userRow = {
  id: users.id,
  firstName: users.firstName,
  lastName: users.lastName,
  email: users.email,
  isActive: users.isActive,
  lastLoginAt: users.lastLoginAt,
  createdAt: users.createdAt,
  role: { id: roles.id, name: roles.name, isSystem: roles.isSystem },
};

const inOrg = () => eq(users.organizationId, currentOrgId()!);

export async function listOrgUsers(args: {
  page: number;
  limit: number;
  search?: string;
  roleId?: string;
  status?: "active" | "inactive";
}) {
  const conds = [inOrg()];
  if (args.search) {
    const s = `%${args.search}%`;
    conds.push(or(ilike(users.firstName, s), ilike(users.lastName, s), ilike(users.email, s))!);
  }
  if (args.roleId) conds.push(eq(users.role, args.roleId));
  if (args.status) conds.push(eq(users.isActive, args.status === "active"));
  const where = and(...conds);
  const rows = await db
    .select(userRow)
    .from(users)
    .innerJoin(roles, eq(roles.id, users.role))
    .where(where)
    .orderBy(desc(users.createdAt))
    .limit(args.limit)
    .offset((args.page - 1) * args.limit);
  const [c] = await db.select({ count: count() }).from(users).where(where);
  return { rows, total: c?.count ?? 0 };
}

export async function findOrgUser(id: string) {
  const [row] = await db
    .select(userRow)
    .from(users)
    .innerJoin(roles, eq(roles.id, users.role))
    .where(and(eq(users.id, id), inOrg()))
    .limit(1);
  return row;
}

export async function insertOrgUser(data: Omit<NewUser, "organizationId">) {
  const [u] = await db
    .insert(users)
    .values({ ...data, organizationId: currentOrgId()! })
    .returning({ id: users.id });
  return u!;
}

export async function updateOrgUser(
  id: string,
  data: { firstName?: string; lastName?: string; role?: string; isActive?: boolean },
) {
  await db
    .update(users)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(users.id, id), inOrg()));
}

export async function setOrgUserPassword(id: string, passwordHash: string) {
  await db
    .update(users)
    .set({ password: passwordHash, passwordChangedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(users.id, id), inOrg()));
}

/** Active users holding any system Owner role in this company, optionally excluding one user. */
export async function countActiveOwners(excludeUserId?: string): Promise<number> {
  const conds = [
    inOrg(),
    eq(users.isActive, true),
    eq(roles.isSystem, true),
    eq(roles.name, "Owner"),
  ];
  if (excludeUserId) conds.push(ne(users.id, excludeUserId));
  const [c] = await db
    .select({ count: count() })
    .from(users)
    .innerJoin(roles, eq(roles.id, users.role))
    .where(and(...conds));
  return c?.count ?? 0;
}
