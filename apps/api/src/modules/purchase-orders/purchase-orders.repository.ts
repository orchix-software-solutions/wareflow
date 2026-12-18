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
  sql,
  type SQL,
} from "drizzle-orm";
import {
  db,
  purchaseOrders,
  purchaseOrderItems,
  suppliers,
  warehouses,
  products,
  units,
  type PurchaseOrder,
  type NewPurchaseOrder,
  type PurchaseOrderItem,
  type NewPurchaseOrderItem,
} from "@wareflow/db";

export type PurchaseOrderWithNames = PurchaseOrder & {
  supplierName: string | null;
  supplierContactPerson: string | null;
  warehouseName: string | null;
};

export type PurchaseOrderItemWithProduct = PurchaseOrderItem & {
  productName: string | null;
};

const selection = {
  ...getTableColumns(purchaseOrders),
  supplierName: suppliers.name,
  supplierContactPerson: suppliers.contactPerson,
  warehouseName: warehouses.name,
};

function withJoins<T extends ReturnType<typeof db.select>>(q: T) {
  return q
    .from(purchaseOrders)
    .leftJoin(suppliers, eq(purchaseOrders.supplierId, suppliers.id))
    .leftJoin(warehouses, eq(purchaseOrders.warehouseId, warehouses.id));
}

export interface ListPurchaseOrdersArgs {
  page: number;
  limit: number;
  search?: string;
  status?: string;
  supplierId?: string;
  warehouseId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  sort?: string;
  order: "asc" | "desc";
}

const SORT_COLUMNS = {
  ponumber: purchaseOrders.poNumber,
  status: purchaseOrders.status,
  orderdate: purchaseOrders.orderDate,
  total: purchaseOrders.total,
  createdat: purchaseOrders.createdAt,
  updatedat: purchaseOrders.updatedAt,
} as const;

function buildListWhere(args: ListPurchaseOrdersArgs): SQL | undefined {
  const conditions: SQL[] = [isNull(purchaseOrders.deletedAt)];

  if (args.search) {
    conditions.push(ilike(purchaseOrders.poNumber, `%${args.search}%`));
  }
  if (args.status) conditions.push(eq(purchaseOrders.status, args.status));
  if (args.supplierId) conditions.push(eq(purchaseOrders.supplierId, args.supplierId));
  if (args.warehouseId) conditions.push(eq(purchaseOrders.warehouseId, args.warehouseId));
  if (args.dateFrom) conditions.push(gte(purchaseOrders.orderDate, args.dateFrom));
  if (args.dateTo) conditions.push(lte(purchaseOrders.orderDate, args.dateTo));

  return and(...conditions);
}

export async function listPurchaseOrders(
  args: ListPurchaseOrdersArgs,
): Promise<{ rows: PurchaseOrderWithNames[]; total: number }> {
  const where = buildListWhere(args);
  const sortColumn =
    SORT_COLUMNS[args.sort as keyof typeof SORT_COLUMNS] ?? purchaseOrders.createdAt;
  const orderBy = args.order === "asc" ? asc(sortColumn) : desc(sortColumn);

  const rows = (await withJoins(db.select(selection))
    .where(where)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset((args.page - 1) * args.limit)) as PurchaseOrderWithNames[];

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(purchaseOrders)
    .where(where);

  return { rows, total: countRow?.count ?? 0 };
}

export async function findPurchaseOrderById(
  id: string,
): Promise<PurchaseOrderWithNames | undefined> {
  const rows = (await withJoins(db.select(selection)).where(
    and(eq(purchaseOrders.id, id), isNull(purchaseOrders.deletedAt)),
  )) as PurchaseOrderWithNames[];
  return rows[0];
}

export async function findItemsForPurchaseOrder(
  purchaseOrderId: string,
): Promise<PurchaseOrderItemWithProduct[]> {
  const rows = await db
    .select({
      ...getTableColumns(purchaseOrderItems),
      productName: products.name,
    })
    .from(purchaseOrderItems)
    .leftJoin(products, eq(purchaseOrderItems.productId, products.id))
    .where(eq(purchaseOrderItems.purchaseOrderId, purchaseOrderId))
    .orderBy(asc(purchaseOrderItems.createdAt));
  return rows as PurchaseOrderItemWithProduct[];
}

/** Product id -> unit name, used to snapshot the unit onto each line item at order time. */
export async function getProductUnits(productIds: string[]): Promise<Map<string, string>> {
  if (productIds.length === 0) return new Map();
  const rows = await db
    .select({ id: products.id, unit: units.name })
    .from(products)
    .leftJoin(units, eq(products.unitId, units.id))
    .where(inArray(products.id, productIds));
  return new Map(rows.map((r) => [r.id, r.unit ?? ""]));
}

export async function insertPurchaseOrderWithItems(
  header: NewPurchaseOrder,
  items: Omit<NewPurchaseOrderItem, "purchaseOrderId">[],
): Promise<PurchaseOrder> {
  return db.transaction(async (tx) => {
    const [order] = await tx.insert(purchaseOrders).values(header).returning();
    if (!order) throw new Error("Failed to create purchase order");

    if (items.length > 0) {
      await tx
        .insert(purchaseOrderItems)
        .values(items.map((item) => ({ ...item, purchaseOrderId: order.id })));
    }

    return order;
  });
}

export async function updatePurchaseOrder(
  id: string,
  headerChanges: Partial<NewPurchaseOrder>,
  items?: Omit<NewPurchaseOrderItem, "purchaseOrderId">[],
): Promise<PurchaseOrder | undefined> {
  return db.transaction(async (tx) => {
    const [order] = await tx
      .update(purchaseOrders)
      .set({ ...headerChanges, updatedAt: new Date() })
      .where(eq(purchaseOrders.id, id))
      .returning();

    if (items) {
      await tx.delete(purchaseOrderItems).where(eq(purchaseOrderItems.purchaseOrderId, id));
      if (items.length > 0) {
        await tx
          .insert(purchaseOrderItems)
          .values(items.map((item) => ({ ...item, purchaseOrderId: id })));
      }
    }

    return order;
  });
}

export async function softDeletePurchaseOrder(id: string): Promise<void> {
  const now = new Date();
  await db
    .update(purchaseOrders)
    .set({ deletedAt: now, updatedAt: now })
    .where(eq(purchaseOrders.id, id));
}
