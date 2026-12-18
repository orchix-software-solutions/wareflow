import { and, asc, desc, eq, ilike, inArray, isNull, sql, type SQL } from "drizzle-orm";
import {
  db,
  warehouses,
  products,
  inventory,
  type Warehouse,
  type NewWarehouse,
} from "@wareflow/db";

export interface ListWarehousesArgs {
  page: number;
  limit: number;
  search?: string;
  status?: "active" | "inactive";
  sort?: string;
  order: "asc" | "desc";
}

const SORT_COLUMNS = {
  name: warehouses.name,
  status: warehouses.isActive,
  createdat: warehouses.createdAt,
  updatedat: warehouses.updatedAt,
} as const;

function buildListWhere(args: ListWarehousesArgs): SQL | undefined {
  const conditions: SQL[] = [isNull(warehouses.deletedAt)];

  if (args.search) {
    conditions.push(
      sql`(${ilike(warehouses.name, `%${args.search}%`)} OR ${ilike(warehouses.code, `%${args.search}%`)} OR ${ilike(warehouses.city, `%${args.search}%`)})`,
    );
  }
  if (args.status) {
    conditions.push(eq(warehouses.isActive, args.status === "active"));
  }

  return and(...conditions);
}

export async function listWarehouses(
  args: ListWarehousesArgs,
): Promise<{ rows: Warehouse[]; total: number }> {
  const where = buildListWhere(args);
  const sortColumn = SORT_COLUMNS[args.sort as keyof typeof SORT_COLUMNS] ?? warehouses.createdAt;
  const orderBy = args.order === "asc" ? asc(sortColumn) : desc(sortColumn);

  const rows = await db
    .select()
    .from(warehouses)
    .where(where)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset((args.page - 1) * args.limit);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(warehouses)
    .where(where);

  return { rows, total: countRow?.count ?? 0 };
}

export async function findWarehouseById(id: string): Promise<Warehouse | undefined> {
  return db.query.warehouses.findFirst({
    where: and(eq(warehouses.id, id), isNull(warehouses.deletedAt)),
  });
}

/** Product counts per warehouse (non-deleted products). */
export async function getProductCounts(warehouseIds: string[]): Promise<Map<string, number>> {
  if (warehouseIds.length === 0) return new Map();
  const rows = await db
    .select({
      warehouseId: products.warehouseId,
      count: sql<number>`count(*)::int`,
    })
    .from(products)
    .where(and(inArray(products.warehouseId, warehouseIds), isNull(products.deletedAt)))
    .groupBy(products.warehouseId);
  return new Map(rows.filter((r) => r.warehouseId).map((r) => [r.warehouseId as string, r.count]));
}

/** Total on-hand stock per warehouse. */
export async function getStockTotals(warehouseIds: string[]): Promise<Map<string, number>> {
  if (warehouseIds.length === 0) return new Map();
  const rows = await db
    .select({
      warehouseId: inventory.warehouseId,
      total: sql<number>`coalesce(sum(${inventory.quantity}), 0)::int`,
    })
    .from(inventory)
    .where(inArray(inventory.warehouseId, warehouseIds))
    .groupBy(inventory.warehouseId);
  return new Map(rows.map((r) => [r.warehouseId, r.total]));
}

export async function countProductsForWarehouse(warehouseId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(and(eq(products.warehouseId, warehouseId), isNull(products.deletedAt)));
  return row?.count ?? 0;
}

export async function insertWarehouse(data: NewWarehouse): Promise<Warehouse> {
  const [warehouse] = await db.insert(warehouses).values(data).returning();
  return warehouse as Warehouse;
}

export async function updateWarehouse(
  id: string,
  data: Partial<NewWarehouse>,
): Promise<Warehouse | undefined> {
  const [warehouse] = await db
    .update(warehouses)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(warehouses.id, id))
    .returning();
  return warehouse;
}

export async function softDeleteWarehouse(id: string): Promise<void> {
  const now = new Date();
  await db.update(warehouses).set({ deletedAt: now, updatedAt: now }).where(eq(warehouses.id, id));
}
