import { and, asc, desc, eq, ilike, inArray, isNull, ne, sql, type SQL } from "drizzle-orm";
import { db, unitCategories, units, type UnitCategory, type NewUnitCategory } from "@wareflow/db";

export interface ListUnitCategoriesArgs {
  page: number;
  limit: number;
  search?: string;
  status?: "active" | "inactive";
  sort?: string;
  order: "asc" | "desc";
}

const SORT_COLUMNS = {
  name: unitCategories.name,
  status: unitCategories.isActive,
  createdat: unitCategories.createdAt,
  updatedat: unitCategories.updatedAt,
} as const;

function buildListWhere(args: ListUnitCategoriesArgs): SQL | undefined {
  const conditions: SQL[] = [isNull(unitCategories.deletedAt)];

  if (args.search) {
    conditions.push(ilike(unitCategories.name, `%${args.search}%`));
  }
  if (args.status) {
    conditions.push(eq(unitCategories.isActive, args.status === "active"));
  }

  return and(...conditions);
}

export async function listUnitCategories(
  args: ListUnitCategoriesArgs,
): Promise<{ rows: UnitCategory[]; total: number }> {
  const where = buildListWhere(args);
  const sortColumn =
    SORT_COLUMNS[args.sort as keyof typeof SORT_COLUMNS] ?? unitCategories.createdAt;
  const orderBy = args.order === "asc" ? asc(sortColumn) : desc(sortColumn);

  const rows = await db
    .select()
    .from(unitCategories)
    .where(where)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset((args.page - 1) * args.limit);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(unitCategories)
    .where(where);

  return { rows, total: countRow?.count ?? 0 };
}

export async function findUnitCategoryById(id: string): Promise<UnitCategory | undefined> {
  return db.query.unitCategories.findFirst({
    where: and(eq(unitCategories.id, id), isNull(unitCategories.deletedAt)),
  });
}

/** Finds a non-deleted unit category with a matching name (case-insensitive), optionally excluding one id. */
export async function findUnitCategoryByName(
  name: string,
  excludeId?: string,
): Promise<UnitCategory | undefined> {
  const conditions: SQL[] = [
    isNull(unitCategories.deletedAt),
    sql`lower(${unitCategories.name}) = lower(${name})`,
  ];
  if (excludeId) {
    conditions.push(ne(unitCategories.id, excludeId));
  }
  return db.query.unitCategories.findFirst({ where: and(...conditions) });
}

/** Number of non-deleted units currently assigned to a category — backs the list "Units Count" and the delete guard. */
export async function countUnitsForCategory(categoryId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(units)
    .where(and(eq(units.categoryId, categoryId), isNull(units.deletedAt)));
  return row?.count ?? 0;
}

/** Units count per category in one aggregate query, for the list endpoint. */
export async function countUnitsForCategories(categoryIds: string[]): Promise<Map<string, number>> {
  if (categoryIds.length === 0) return new Map();
  const rows = await db
    .select({ categoryId: units.categoryId, count: sql<number>`count(*)::int` })
    .from(units)
    .where(and(isNull(units.deletedAt), inArray(units.categoryId, categoryIds)))
    .groupBy(units.categoryId);
  return new Map(
    rows.filter((r) => r.categoryId !== null).map((r) => [r.categoryId as string, r.count]),
  );
}

export async function insertUnitCategory(data: NewUnitCategory): Promise<UnitCategory> {
  const [category] = await db.insert(unitCategories).values(data).returning();
  return category as UnitCategory;
}

export async function updateUnitCategory(
  id: string,
  data: Partial<NewUnitCategory>,
): Promise<UnitCategory | undefined> {
  const [category] = await db
    .update(unitCategories)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(unitCategories.id, id))
    .returning();
  return category;
}

export async function softDeleteUnitCategory(id: string): Promise<void> {
  const now = new Date();
  await db
    .update(unitCategories)
    .set({ deletedAt: now, updatedAt: now })
    .where(eq(unitCategories.id, id));
}
