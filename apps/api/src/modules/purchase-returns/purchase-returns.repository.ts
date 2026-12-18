import {
  and,
  asc,
  desc,
  eq,
  getTableColumns,
  gte,
  ilike,
  inArray,
  lte,
  ne,
  sql,
  type SQL,
} from "drizzle-orm";
import {
  db,
  purchaseReturns,
  purchaseReturnItems,
  suppliers,
  warehouses,
  purchaseOrders,
  goodsReceipts,
  goodsReceiptItems,
  products,
  type PurchaseReturn,
  type NewPurchaseReturn,
  type PurchaseReturnItem,
  type NewPurchaseReturnItem,
} from "@wareflow/db";

export type PurchaseReturnWithNames = PurchaseReturn & {
  supplierName: string | null;
  warehouseName: string | null;
  poNumber: string | null;
  grNumber: string | null;
  itemCount: number;
};

export type PurchaseReturnItemWithProduct = PurchaseReturnItem & {
  productName: string | null;
};

const selection = {
  ...getTableColumns(purchaseReturns),
  supplierName: suppliers.name,
  warehouseName: warehouses.name,
  poNumber: purchaseOrders.poNumber,
  grNumber: goodsReceipts.grNumber,
  // Correlated scalar subquery — cheaper than a LEFT JOIN + GROUP BY across the
  // existing header joins, and avoids duplicating a row per line item.
  itemCount: sql<number>`(select count(*) from ${purchaseReturnItems} where ${purchaseReturnItems.purchaseReturnId} = ${purchaseReturns.id})::int`,
};

function withJoins<T extends ReturnType<typeof db.select>>(q: T) {
  return q
    .from(purchaseReturns)
    .leftJoin(suppliers, eq(purchaseReturns.supplierId, suppliers.id))
    .leftJoin(warehouses, eq(purchaseReturns.warehouseId, warehouses.id))
    .leftJoin(purchaseOrders, eq(purchaseReturns.purchaseOrderId, purchaseOrders.id))
    .leftJoin(goodsReceipts, eq(purchaseReturns.goodsReceiptId, goodsReceipts.id));
}

export interface ListPurchaseReturnsArgs {
  page: number;
  limit: number;
  search?: string;
  status?: string;
  supplierId?: string;
  warehouseId?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: string;
  order: "asc" | "desc";
}

export interface PurchaseReturnSummaryRow {
  totalReturns: number;
  completedCount: number;
  draftCount: number;
  totalReturnValue: number;
}

const SORT_COLUMNS = {
  returnnumber: purchaseReturns.returnNumber,
  status: purchaseReturns.status,
  returndate: purchaseReturns.returnDate,
  total: purchaseReturns.total,
  createdat: purchaseReturns.createdAt,
  updatedat: purchaseReturns.updatedAt,
} as const;

function buildListWhere(args: ListPurchaseReturnsArgs): SQL | undefined {
  const conditions: SQL[] = [];

  if (args.search) {
    conditions.push(
      sql`(${ilike(purchaseReturns.returnNumber, `%${args.search}%`)} OR ${ilike(suppliers.name, `%${args.search}%`)} OR ${ilike(purchaseOrders.poNumber, `%${args.search}%`)} OR ${ilike(goodsReceipts.grNumber, `%${args.search}%`)})`,
    );
  }
  if (args.status) conditions.push(eq(purchaseReturns.status, args.status));
  if (args.supplierId) conditions.push(eq(purchaseReturns.supplierId, args.supplierId));
  if (args.warehouseId) conditions.push(eq(purchaseReturns.warehouseId, args.warehouseId));
  if (args.dateFrom) conditions.push(gte(purchaseReturns.returnDate, args.dateFrom));
  if (args.dateTo) conditions.push(lte(purchaseReturns.returnDate, args.dateTo));

  return conditions.length ? and(...conditions) : undefined;
}

export async function listPurchaseReturns(
  args: ListPurchaseReturnsArgs,
): Promise<{ rows: PurchaseReturnWithNames[]; total: number; summary: PurchaseReturnSummaryRow }> {
  const where = buildListWhere(args);
  const sortColumn =
    SORT_COLUMNS[args.sort as keyof typeof SORT_COLUMNS] ?? purchaseReturns.createdAt;
  const orderBy = args.order === "asc" ? asc(sortColumn) : desc(sortColumn);

  const rows = (await withJoins(db.select(selection))
    .where(where)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset((args.page - 1) * args.limit)) as PurchaseReturnWithNames[];

  const countQuery = db
    .select({ count: sql<number>`count(*)::int` })
    .from(purchaseReturns)
    .leftJoin(suppliers, eq(purchaseReturns.supplierId, suppliers.id))
    .leftJoin(purchaseOrders, eq(purchaseReturns.purchaseOrderId, purchaseOrders.id))
    .leftJoin(goodsReceipts, eq(purchaseReturns.goodsReceiptId, goodsReceipts.id));
  const [countRow] = await countQuery.where(where);

  const summaryQuery = db
    .select({
      totalReturns: sql<number>`count(*)::int`,
      completedCount: sql<number>`count(*) filter (where ${purchaseReturns.status} = 'completed')::int`,
      draftCount: sql<number>`count(*) filter (where ${purchaseReturns.status} = 'draft')::int`,
      totalReturnValue: sql<string>`coalesce(sum(${purchaseReturns.total}) filter (where ${purchaseReturns.status} != 'cancelled'), 0)::numeric`,
    })
    .from(purchaseReturns)
    .leftJoin(suppliers, eq(purchaseReturns.supplierId, suppliers.id))
    .leftJoin(purchaseOrders, eq(purchaseReturns.purchaseOrderId, purchaseOrders.id))
    .leftJoin(goodsReceipts, eq(purchaseReturns.goodsReceiptId, goodsReceipts.id));
  const [summaryRow] = await summaryQuery.where(where);

  const summary: PurchaseReturnSummaryRow = {
    totalReturns: summaryRow?.totalReturns ?? 0,
    completedCount: summaryRow?.completedCount ?? 0,
    draftCount: summaryRow?.draftCount ?? 0,
    totalReturnValue: Number(summaryRow?.totalReturnValue ?? 0),
  };

  return { rows, total: countRow?.count ?? 0, summary };
}

export async function findPurchaseReturnById(
  id: string,
): Promise<PurchaseReturnWithNames | undefined> {
  const rows = (await withJoins(db.select(selection)).where(
    eq(purchaseReturns.id, id),
  )) as PurchaseReturnWithNames[];
  return rows[0];
}

export async function findItemsForPurchaseReturn(
  purchaseReturnId: string,
): Promise<PurchaseReturnItemWithProduct[]> {
  const rows = await db
    .select({
      ...getTableColumns(purchaseReturnItems),
      productName: products.name,
    })
    .from(purchaseReturnItems)
    .leftJoin(products, eq(purchaseReturnItems.productId, products.id))
    .where(eq(purchaseReturnItems.purchaseReturnId, purchaseReturnId))
    .orderBy(asc(purchaseReturnItems.createdAt));
  return rows as PurchaseReturnItemWithProduct[];
}

export async function insertPurchaseReturnWithItems(
  header: NewPurchaseReturn,
  items: Omit<NewPurchaseReturnItem, "purchaseReturnId">[],
): Promise<PurchaseReturn> {
  return db.transaction(async (tx) => {
    const [ret] = await tx.insert(purchaseReturns).values(header).returning();
    if (!ret) throw new Error("Failed to create purchase return");

    if (items.length > 0) {
      await tx
        .insert(purchaseReturnItems)
        .values(items.map((item) => ({ ...item, purchaseReturnId: ret.id })));
    }

    return ret;
  });
}

export async function updatePurchaseReturn(
  id: string,
  headerChanges: Partial<NewPurchaseReturn>,
  items?: Omit<NewPurchaseReturnItem, "purchaseReturnId">[],
): Promise<PurchaseReturn | undefined> {
  return db.transaction(async (tx) => {
    const [ret] = await tx
      .update(purchaseReturns)
      .set({ ...headerChanges, updatedAt: new Date() })
      .where(eq(purchaseReturns.id, id))
      .returning();

    if (items) {
      await tx.delete(purchaseReturnItems).where(eq(purchaseReturnItems.purchaseReturnId, id));
      if (items.length > 0) {
        await tx
          .insert(purchaseReturnItems)
          .values(items.map((item) => ({ ...item, purchaseReturnId: id })));
      }
    }

    return ret;
  });
}

export async function updatePurchaseReturnStatus(
  id: string,
  status: string,
): Promise<PurchaseReturn | undefined> {
  const [ret] = await db
    .update(purchaseReturns)
    .set({ status, updatedAt: new Date() })
    .where(eq(purchaseReturns.id, id))
    .returning();
  return ret;
}

// Hard delete: purchase_returns carries no deletedAt column (unlike purchase_orders) —
// only draft returns (nothing depends on them yet) are ever deletable, enforced in the service.
export async function deletePurchaseReturn(id: string): Promise<void> {
  await db.delete(purchaseReturns).where(eq(purchaseReturns.id, id));
}

/**
 * For a PO item, computes how much stock is still eligible to be returned:
 *   totalReceived = sum of quantityReceived across CONFIRMED goods receipts for this PO item
 *   totalReturned = sum of returnQuantity across draft + completed purchase returns for this PO item
 *                   (draft returns count against the total so two concurrent drafts can't both
 *                   claim more than was ever received; cancelled returns are excluded)
 *   remaining = totalReceived - totalReturned
 *
 * `excludePurchaseReturnId` is passed when re-validating an existing draft's own line items, so
 * its previous quantities don't count against themselves.
 */
export async function getReturnableQuantity(
  purchaseOrderItemId: string,
  excludePurchaseReturnId?: string,
): Promise<{ totalReceived: number; totalReturned: number; remaining: number }> {
  const [receivedRow] = await db
    .select({ total: sql<number>`coalesce(sum(${goodsReceiptItems.quantityReceived}), 0)::int` })
    .from(goodsReceiptItems)
    .innerJoin(goodsReceipts, eq(goodsReceiptItems.goodsReceiptId, goodsReceipts.id))
    .where(
      and(
        eq(goodsReceiptItems.purchaseOrderItemId, purchaseOrderItemId),
        eq(goodsReceipts.status, "confirmed"),
      ),
    );

  const returnedConditions: SQL[] = [
    eq(purchaseReturnItems.purchaseOrderItemId, purchaseOrderItemId),
    inArray(purchaseReturns.status, ["draft", "completed"]),
  ];
  if (excludePurchaseReturnId) {
    returnedConditions.push(ne(purchaseReturns.id, excludePurchaseReturnId));
  }

  const [returnedRow] = await db
    .select({ total: sql<number>`coalesce(sum(${purchaseReturnItems.returnQuantity}), 0)::int` })
    .from(purchaseReturnItems)
    .innerJoin(purchaseReturns, eq(purchaseReturnItems.purchaseReturnId, purchaseReturns.id))
    .where(and(...returnedConditions));

  const totalReceived = receivedRow?.total ?? 0;
  const totalReturned = returnedRow?.total ?? 0;
  return { totalReceived, totalReturned, remaining: totalReceived - totalReturned };
}
