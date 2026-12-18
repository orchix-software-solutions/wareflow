import { alias } from "drizzle-orm/pg-core";
import { and, asc, desc, eq, getTableColumns, ilike, isNull, ne, sql, type SQL } from "drizzle-orm";
import { db, units, unitCategories, users, products, type Unit, type NewUnit } from "@wareflow/db";

const baseUnits = alias(units, "base_units");

export type UnitWithNames = Unit & {
  categoryName: string | null;
  baseUnitName: string | null;
  baseUnitShortCode: string | null;
  createdByName: string | null;
};

const selection = {
  ...getTableColumns(units),
  categoryName: unitCategories.name,
  baseUnitName: baseUnits.name,
  baseUnitShortCode: baseUnits.shortCode,
  createdByFirstName: users.firstName,
  createdByLastName: users.lastName,
};

function withJoins<T extends ReturnType<typeof db.select>>(q: T) {
  return q
    .from(units)
    .leftJoin(unitCategories, eq(units.categoryId, unitCategories.id))
    .leftJoin(baseUnits, eq(units.baseUnitId, baseUnits.id))
    .leftJoin(users, eq(units.createdBy, users.id));
}

type SelectedUnitRow = Unit & {
  categoryName: string | null;
  baseUnitName: string | null;
  baseUnitShortCode: string | null;
  createdByFirstName: string | null;
  createdByLastName: string | null;
};

function toUnitWithNames(row: SelectedUnitRow): UnitWithNames {
  return {
    ...row,
    createdByName: row.createdByFirstName
      ? `${row.createdByFirstName} ${row.createdByLastName ?? ""}`.trim()
      : null,
  };
}

export interface ListUnitsArgs {
  page: number;
  limit: number;
  search?: string;
  status?: "active" | "inactive";
  categoryId?: string;
  sort?: string;
  order: "asc" | "desc";
}

const SORT_COLUMNS = {
  name: units.name,
  shortcode: units.shortCode,
  status: units.isActive,
  createdat: units.createdAt,
  updatedat: units.updatedAt,
  default: units.isDefault,
} as const;

function buildListWhere(args: ListUnitsArgs): SQL | undefined {
  const conditions: SQL[] = [isNull(units.deletedAt)];

  if (args.search) {
    conditions.push(
      sql`(${ilike(units.name, `%${args.search}%`)} OR ${ilike(units.shortCode, `%${args.search}%`)} OR ${units.categoryId} IN (SELECT id FROM unit_categories WHERE lower(name) LIKE lower(${`%${args.search}%`})))`,
    );
  }
  if (args.status) {
    conditions.push(eq(units.isActive, args.status === "active"));
  }
  if (args.categoryId) {
    conditions.push(eq(units.categoryId, args.categoryId));
  }

  return and(...conditions);
}

export async function listUnits(
  args: ListUnitsArgs,
): Promise<{ rows: UnitWithNames[]; total: number }> {
  const where = buildListWhere(args);
  const sortColumn = SORT_COLUMNS[args.sort as keyof typeof SORT_COLUMNS] ?? units.createdAt;
  const orderBy = args.order === "asc" ? asc(sortColumn) : desc(sortColumn);

  const rows = (await withJoins(db.select(selection))
    .where(where)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset((args.page - 1) * args.limit)) as SelectedUnitRow[];

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(units)
    .where(where);

  return { rows: rows.map(toUnitWithNames), total: countRow?.count ?? 0 };
}

export async function findUnitById(id: string): Promise<Unit | undefined> {
  return db.query.units.findFirst({
    where: and(eq(units.id, id), isNull(units.deletedAt)),
  });
}

/** Same as `findUnitById` but includes joined category/base-unit/creator names for the detail view. */
export async function findUnitWithNamesById(id: string): Promise<UnitWithNames | undefined> {
  const rows = (await withJoins(db.select(selection)).where(
    and(eq(units.id, id), isNull(units.deletedAt)),
  )) as SelectedUnitRow[];
  const row = rows[0];
  return row ? toUnitWithNames(row) : undefined;
}

/** Finds a non-deleted unit with a matching name (case-insensitive), optionally excluding one id. */
export async function findUnitByName(name: string, excludeId?: string): Promise<Unit | undefined> {
  const conditions: SQL[] = [isNull(units.deletedAt), sql`lower(${units.name}) = lower(${name})`];
  if (excludeId) {
    conditions.push(ne(units.id, excludeId));
  }
  return db.query.units.findFirst({ where: and(...conditions) });
}

/** Finds a non-deleted unit with a matching short code (case-insensitive), optionally excluding one id. */
export async function findUnitByShortCode(
  shortCode: string,
  excludeId?: string,
): Promise<Unit | undefined> {
  const conditions: SQL[] = [
    isNull(units.deletedAt),
    sql`lower(${units.shortCode}) = lower(${shortCode})`,
  ];
  if (excludeId) {
    conditions.push(ne(units.id, excludeId));
  }
  return db.query.units.findFirst({ where: and(...conditions) });
}

/** The current default unit, if one is set. There should be at most one at any time. */
export async function findDefaultUnit(): Promise<Unit | undefined> {
  return db.query.units.findFirst({
    where: and(eq(units.isDefault, true), isNull(units.deletedAt)),
  });
}

/** The active base unit within a category, if one is set, optionally excluding one id. */
export async function findBaseUnitInCategory(
  categoryId: string,
  excludeId?: string,
): Promise<Unit | undefined> {
  const conditions: SQL[] = [
    eq(units.categoryId, categoryId),
    eq(units.isBaseUnit, true),
    isNull(units.deletedAt),
  ];
  if (excludeId) {
    conditions.push(ne(units.id, excludeId));
  }
  return db.query.units.findFirst({ where: and(...conditions) });
}

/** Number of non-deleted units that reference `unitId` as their base unit — backs the base-unit delete guard. */
export async function countUnitsReferencingAsBase(unitId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(units)
    .where(and(eq(units.baseUnitId, unitId), isNull(units.deletedAt)));
  return row?.count ?? 0;
}

/** Number of non-deleted products assigned to a unit — backs the unit delete guard. */
export async function countProductsForUnit(unitId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(and(eq(products.unitId, unitId), isNull(products.deletedAt)));
  return row?.count ?? 0;
}

export async function insertUnit(data: NewUnit): Promise<Unit> {
  const [unit] = await db.insert(units).values(data).returning();
  return unit as Unit;
}

export async function updateUnit(id: string, data: Partial<NewUnit>): Promise<Unit | undefined> {
  const [unit] = await db
    .update(units)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(units.id, id))
    .returning();
  return unit;
}

export async function softDeleteUnit(id: string): Promise<void> {
  const now = new Date();
  await db.update(units).set({ deletedAt: now, updatedAt: now }).where(eq(units.id, id));
}

/** Clears `isDefault` on every non-deleted unit currently marked default, optionally excluding one id. */
export async function clearDefaultUnit(excludeId?: string): Promise<void> {
  const conditions: SQL[] = [eq(units.isDefault, true), isNull(units.deletedAt)];
  if (excludeId) {
    conditions.push(ne(units.id, excludeId));
  }
  await db
    .update(units)
    .set({ isDefault: false, updatedAt: new Date() })
    .where(and(...conditions));
}

/**
 * Atomically marks a unit as the default, clearing the flag on every other
 * unit first. Runs inside a single transaction so two concurrent requests
 * can never leave two rows both marked as default.
 */
export async function setAsDefault(id: string): Promise<Unit | undefined> {
  return db.transaction(async (tx) => {
    const now = new Date();

    await tx
      .update(units)
      .set({ isDefault: false, updatedAt: now })
      .where(and(ne(units.id, id), eq(units.isDefault, true), isNull(units.deletedAt)));

    const [unit] = await tx
      .update(units)
      .set({ isDefault: true, updatedAt: now })
      .where(eq(units.id, id))
      .returning();

    return unit;
  });
}
