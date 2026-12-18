import {
  and,
  asc,
  desc,
  eq,
  getTableColumns,
  gte,
  ilike,
  inArray,
  isNull,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import {
  db,
  salesOrders,
  salesOrderItems,
  customers,
  warehouses,
  products,
  units,
  type SalesOrder,
  type NewSalesOrder,
  type SalesOrderItem,
  type NewSalesOrderItem,
} from "@wareflow/db";

export type SalesOrderWithNames = SalesOrder & {
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  customerCompany: string | null;
  warehouseName: string | null;
};

export type SalesOrderItemWithProduct = SalesOrderItem & {
  productName: string | null;
};

const selection = {
  ...getTableColumns(salesOrders),
  customerName: customers.name,
  customerEmail: customers.email,
  customerPhone: customers.phone,
  customerCompany: customers.company,
  warehouseName: warehouses.name,
};

function withJoins<T extends ReturnType<typeof db.select>>(q: T) {
  return q
    .from(salesOrders)
    .leftJoin(customers, eq(salesOrders.customerId, customers.id))
    .leftJoin(warehouses, eq(salesOrders.warehouseId, warehouses.id));
}

export interface ListSalesOrdersArgs {
  page: number;
  limit: number;
  search?: string;
  status?: string;
  customerId?: string;
  warehouseId?: string;
  salesPerson?: string;
  dateFrom?: Date;
  dateTo?: Date;
  sort?: string;
  order: "asc" | "desc";
}

const SORT_COLUMNS = {
  sonumber: salesOrders.soNumber,
  status: salesOrders.status,
  orderdate: salesOrders.orderDate,
  total: salesOrders.total,
  createdat: salesOrders.createdAt,
  updatedat: salesOrders.updatedAt,
} as const;

function buildListWhere(args: ListSalesOrdersArgs): SQL | undefined {
  const conditions: SQL[] = [isNull(salesOrders.deletedAt)];

  if (args.search) {
    conditions.push(
      or(
        ilike(salesOrders.soNumber, `%${args.search}%`),
        ilike(customers.name, `%${args.search}%`),
        ilike(salesOrders.customerReference, `%${args.search}%`),
        ilike(salesOrders.internalReference, `%${args.search}%`),
        ilike(salesOrders.salesPerson, `%${args.search}%`),
      ) as SQL,
    );
  }
  if (args.status) conditions.push(eq(salesOrders.status, args.status));
  if (args.customerId) conditions.push(eq(salesOrders.customerId, args.customerId));
  if (args.warehouseId) conditions.push(eq(salesOrders.warehouseId, args.warehouseId));
  if (args.salesPerson) conditions.push(ilike(salesOrders.salesPerson, `%${args.salesPerson}%`));
  if (args.dateFrom) conditions.push(gte(salesOrders.orderDate, args.dateFrom));
  if (args.dateTo) conditions.push(lte(salesOrders.orderDate, args.dateTo));

  return and(...conditions);
}

export async function listSalesOrders(
  args: ListSalesOrdersArgs,
): Promise<{ rows: SalesOrderWithNames[]; total: number }> {
  const where = buildListWhere(args);
  const sortColumn = SORT_COLUMNS[args.sort as keyof typeof SORT_COLUMNS] ?? salesOrders.createdAt;
  const orderBy = args.order === "asc" ? asc(sortColumn) : desc(sortColumn);

  const rows = (await withJoins(db.select(selection))
    .where(where)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset((args.page - 1) * args.limit)) as SalesOrderWithNames[];

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(salesOrders)
    .leftJoin(customers, eq(salesOrders.customerId, customers.id))
    .where(where);

  return { rows, total: countRow?.count ?? 0 };
}

export async function findSalesOrderById(id: string): Promise<SalesOrderWithNames | undefined> {
  const rows = (await withJoins(db.select(selection)).where(
    and(eq(salesOrders.id, id), isNull(salesOrders.deletedAt)),
  )) as SalesOrderWithNames[];
  return rows[0];
}

export async function findItemsForSalesOrder(
  salesOrderId: string,
): Promise<SalesOrderItemWithProduct[]> {
  const rows = await db
    .select({
      ...getTableColumns(salesOrderItems),
      productName: products.name,
    })
    .from(salesOrderItems)
    .leftJoin(products, eq(salesOrderItems.productId, products.id))
    .where(eq(salesOrderItems.salesOrderId, salesOrderId))
    .orderBy(asc(salesOrderItems.createdAt));
  return rows as SalesOrderItemWithProduct[];
}

/** Returns Map<productId, { unit, sellingPrice, isActive }> for validation and unit snapshotting. */
export async function getProductUnitsAndPrices(
  productIds: string[],
): Promise<Map<string, { unit: string; sellingPrice: number; isActive: boolean }>> {
  if (productIds.length === 0) return new Map();
  const rows = await db
    .select({
      id: products.id,
      unit: units.name,
      sellingPrice: products.sellingPrice,
      isActive: products.isActive,
    })
    .from(products)
    .leftJoin(units, eq(products.unitId, units.id))
    .where(inArray(products.id, productIds));
  return new Map(
    rows.map((r) => [
      r.id,
      { unit: r.unit ?? "", sellingPrice: Number(r.sellingPrice), isActive: r.isActive },
    ]),
  );
}

export async function insertSalesOrderWithItems(
  header: NewSalesOrder,
  items: Omit<NewSalesOrderItem, "salesOrderId">[],
): Promise<SalesOrder> {
  return db.transaction(async (tx) => {
    const [order] = await tx.insert(salesOrders).values(header).returning();
    if (!order) throw new Error("Failed to create sales order");

    if (items.length > 0) {
      await tx
        .insert(salesOrderItems)
        .values(items.map((item) => ({ ...item, salesOrderId: order.id })));
    }

    return order;
  });
}

export async function updateSalesOrder(
  id: string,
  headerChanges: Partial<NewSalesOrder>,
): Promise<void> {
  await db
    .update(salesOrders)
    .set({ ...headerChanges, updatedAt: new Date() })
    .where(eq(salesOrders.id, id));
}

export async function replaceSalesOrderItems(
  salesOrderId: string,
  items: Omit<NewSalesOrderItem, "salesOrderId">[],
): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(salesOrderItems).where(eq(salesOrderItems.salesOrderId, salesOrderId));
    if (items.length > 0) {
      await tx.insert(salesOrderItems).values(items.map((item) => ({ ...item, salesOrderId })));
    }
  });
}

export async function softDeleteSalesOrder(id: string): Promise<void> {
  const now = new Date();
  await db
    .update(salesOrders)
    .set({ deletedAt: now, updatedAt: now })
    .where(eq(salesOrders.id, id));
}

export async function getSalesOrderSummary(): Promise<{
  total: number;
  draft: number;
  confirmed: number;
  delivered: number;
  totalValue: number;
}> {
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      draft: sql<number>`count(*) filter (where ${salesOrders.status} = 'draft')::int`,
      confirmed: sql<number>`count(*) filter (where ${salesOrders.status} = 'confirmed')::int`,
      delivered: sql<number>`count(*) filter (where ${salesOrders.status} = 'delivered')::int`,
      totalValue: sql<number>`coalesce(sum(${salesOrders.total}), 0)::float8`,
    })
    .from(salesOrders)
    .where(isNull(salesOrders.deletedAt));

  return {
    total: row?.total ?? 0,
    draft: row?.draft ?? 0,
    confirmed: row?.confirmed ?? 0,
    delivered: row?.delivered ?? 0,
    totalValue: row?.totalValue ?? 0,
  };
}
