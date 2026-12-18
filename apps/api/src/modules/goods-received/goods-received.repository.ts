import { and, asc, desc, eq, getTableColumns, gte, ilike, lte, sql, type SQL } from "drizzle-orm";
import {
  db,
  goodsReceipts,
  goodsReceiptItems,
  purchaseOrders,
  purchaseOrderItems,
  suppliers,
  warehouses,
  products,
  type NewGoodsReceipt,
  type NewGoodsReceiptItem,
  type GrItemQc,
} from "@wareflow/db";

import type {
  GoodsReceiptResponse,
  GoodsReceiptItemResponse,
  PaginatedGoodsReceipts,
} from "./goods-received.types";
import type {
  ListGoodsReceiptsParams,
  UpdateGoodsReceiptPayload,
} from "./goods-received.validator";
import type { Tx } from "../stock-movements/inventory-movement.repository";

// ─── column selection for header joins ───────────────────────────────────────

const headerSelection = {
  ...getTableColumns(goodsReceipts),
  poNumber: purchaseOrders.poNumber,
  supplierId: purchaseOrders.supplierId,
  supplierName: suppliers.name,
  warehouseName: warehouses.name,
};

function withHeaderJoins<T extends ReturnType<typeof db.select>>(q: T) {
  return q
    .from(goodsReceipts)
    .leftJoin(purchaseOrders, eq(goodsReceipts.purchaseOrderId, purchaseOrders.id))
    .leftJoin(suppliers, eq(purchaseOrders.supplierId, suppliers.id))
    .leftJoin(warehouses, eq(goodsReceipts.warehouseId, warehouses.id));
}

// ─── item fetch ──────────────────────────────────────────────────────────────

async function fetchItems(grId: string, tx?: typeof db): Promise<GoodsReceiptItemResponse[]> {
  const client = tx ?? db;
  const rows = await client
    .select({
      ...getTableColumns(goodsReceiptItems),
      productName: products.name,
      unit: purchaseOrderItems.unit,
      quantityOrdered: purchaseOrderItems.quantityOrdered,
    })
    .from(goodsReceiptItems)
    .leftJoin(products, eq(goodsReceiptItems.productId, products.id))
    .leftJoin(purchaseOrderItems, eq(goodsReceiptItems.purchaseOrderItemId, purchaseOrderItems.id))
    .where(eq(goodsReceiptItems.goodsReceiptId, grId))
    .orderBy(asc(goodsReceiptItems.createdAt));

  return rows.map((r) => ({
    id: r.id,
    purchaseOrderItemId: r.purchaseOrderItemId,
    productId: r.productId,
    productName: r.productName ?? "",
    unit: r.unit ?? "",
    quantityOrdered: r.quantityOrdered ?? 0,
    quantityReceived: r.quantityReceived,
    notes: r.notes ?? null,
    qcData: r.qcData ?? null,
  }));
}

// ─── shape raw header row to response ────────────────────────────────────────

type HeaderRow = Record<string, unknown>;

function toResponse(row: HeaderRow, items: GoodsReceiptItemResponse[]): GoodsReceiptResponse {
  return {
    id: row["id"] as string,
    grNumber: row["grNumber"] as string,
    status: row["status"] as string,
    purchaseOrderId: row["purchaseOrderId"] as string,
    poNumber: (row["poNumber"] as string | null) ?? "",
    supplierName: (row["supplierName"] as string | null) ?? "",
    warehouseId: row["warehouseId"] as string,
    warehouseName: (row["warehouseName"] as string | null) ?? "",
    receivedDate: row["receivedDate"] as string,
    notes: (row["notes"] as string | null) ?? null,
    createdBy: (row["createdBy"] as string | null) ?? null,
    createdAt: (row["createdAt"] as Date).toISOString(),
    updatedAt: (row["updatedAt"] as Date).toISOString(),
    items,
  };
}

// ─── SORT ────────────────────────────────────────────────────────────────────

const SORT_COLUMNS = {
  grnumber: goodsReceipts.grNumber,
  receiveddate: goodsReceipts.receivedDate,
  updatedat: goodsReceipts.updatedAt,
} as const;

// ─── WHERE builder ───────────────────────────────────────────────────────────

function buildWhere(params: ListGoodsReceiptsParams): SQL | undefined {
  const conditions: SQL[] = [];

  if (params.search) conditions.push(ilike(goodsReceipts.grNumber, `%${params.search}%`));
  if (params.purchaseOrderId)
    conditions.push(eq(goodsReceipts.purchaseOrderId, params.purchaseOrderId));
  if (params.warehouseId) conditions.push(eq(goodsReceipts.warehouseId, params.warehouseId));
  if (params.status) conditions.push(eq(goodsReceipts.status, params.status));
  if (params.dateFrom) conditions.push(gte(goodsReceipts.receivedDate, params.dateFrom));
  if (params.dateTo) conditions.push(lte(goodsReceipts.receivedDate, params.dateTo));

  return conditions.length ? and(...conditions) : undefined;
}

// ─── PUBLIC API ──────────────────────────────────────────────────────────────

export async function listGoodsReceipts(
  params: ListGoodsReceiptsParams,
): Promise<PaginatedGoodsReceipts> {
  const where = buildWhere(params);
  const sortCol = SORT_COLUMNS[params.sortby] ?? goodsReceipts.updatedAt;
  const orderBy = params.order === "asc" ? asc(sortCol) : desc(sortCol);

  const rows = await withHeaderJoins(db.select(headerSelection))
    .where(where)
    .orderBy(orderBy)
    .limit(params.limit)
    .offset((params.page - 1) * params.limit);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(goodsReceipts)
    .where(where);

  const total = countRow?.count ?? 0;
  const data = (rows as HeaderRow[]).map((r) => toResponse(r, []));

  return {
    data,
    meta: {
      page: params.page,
      limit: params.limit,
      total,
      totalPages: Math.ceil(total / params.limit),
      hasMore: params.page * params.limit < total,
    },
  };
}

export async function getGoodsReceipt(id: string): Promise<GoodsReceiptResponse | null> {
  const rows = await withHeaderJoins(db.select(headerSelection)).where(eq(goodsReceipts.id, id));
  const row = rows[0] as HeaderRow | undefined;
  if (!row) return null;

  const items = await fetchItems(id);
  return toResponse(row, items);
}

export async function createGoodsReceiptRecord(
  data: {
    grNumber: string;
    purchaseOrderId: string;
    warehouseId: string;
    receivedDate: string;
    notes?: string | null;
    status: "draft" | "confirmed";
    createdBy?: string | null;
    items: Array<{
      purchaseOrderItemId: string;
      productId: string;
      quantityReceived: number;
      notes?: string | null;
      qcData?: GrItemQc[] | null;
    }>;
  },
  tx?: Tx,
): Promise<GoodsReceiptResponse> {
  const { items, ...header } = data;

  const doInsert = async (client: Tx | typeof db): Promise<string> => {
    const [gr] = await client
      .insert(goodsReceipts)
      .values(header as NewGoodsReceipt)
      .returning();
    if (!gr) throw new Error("Failed to insert goods receipt");

    if (items.length > 0) {
      await client
        .insert(goodsReceiptItems)
        .values(
          items.map((item) => ({ ...item, goodsReceiptId: gr.id }) satisfies NewGoodsReceiptItem),
        );
    }

    return gr.id as string;
  };

  const grId = tx ? await doInsert(tx) : await db.transaction(doInsert);
  const result = await getGoodsReceipt(grId);
  if (!result) throw new Error("Failed to fetch created goods receipt");
  return result;
}

export async function updateGoodsReceiptRecord(
  id: string,
  data: UpdateGoodsReceiptPayload,
): Promise<GoodsReceiptResponse | null> {
  const { items, ...headerChanges } = data;

  await db.transaction(async (tx) => {
    if (Object.keys(headerChanges).length) {
      await tx
        .update(goodsReceipts)
        .set({ ...headerChanges, updatedAt: new Date() })
        .where(eq(goodsReceipts.id, id));
    }

    if (items !== undefined) {
      await tx.delete(goodsReceiptItems).where(eq(goodsReceiptItems.goodsReceiptId, id));
      if (items.length > 0) {
        await tx
          .insert(goodsReceiptItems)
          .values(
            items.map((item) => ({ ...item, goodsReceiptId: id }) satisfies NewGoodsReceiptItem),
          );
      }
    }
  });

  return getGoodsReceipt(id);
}

export async function deleteGoodsReceiptRecord(id: string): Promise<boolean> {
  const deleted = await db
    .delete(goodsReceipts)
    .where(eq(goodsReceipts.id, id))
    .returning({ id: goodsReceipts.id });
  return deleted.length > 0;
}

export async function confirmGoodsReceiptRecord(id: string, tx: Tx): Promise<void> {
  await tx
    .update(goodsReceipts)
    .set({ status: "confirmed", updatedAt: new Date() })
    .where(eq(goodsReceipts.id, id));
}
