import { and, desc, eq, gte, inArray, isNull, lt, lte, sql } from "drizzle-orm";
import {
  db,
  inventory,
  products,
  purchaseOrders,
  salesOrderItems,
  salesOrders,
  stockMovements,
  warehouses,
} from "@wareflow/db";

/** Statuses that count as committed money — drafts and cancellations are excluded. */
const SALES_COUNTED = ["confirmed", "partially_delivered", "delivered"];
const PURCHASES_COUNTED = ["sent", "partially_received", "received"];
const SALES_OPEN = ["draft", "confirmed", "partially_delivered"];

const salesBetween = (from: Date, to: Date) =>
  and(
    isNull(salesOrders.deletedAt),
    inArray(salesOrders.status, SALES_COUNTED),
    gte(salesOrders.orderDate, from),
    lt(salesOrders.orderDate, to),
  );

const purchasesBetween = (from: Date, to: Date) =>
  and(
    isNull(purchaseOrders.deletedAt),
    inArray(purchaseOrders.status, PURCHASES_COUNTED),
    gte(purchaseOrders.orderDate, from),
    lt(purchaseOrders.orderDate, to),
  );

export async function sumSales(from: Date, to: Date): Promise<{ value: number; count: number }> {
  const [row] = await db
    .select({
      value: sql<string>`coalesce(sum(${salesOrders.total}), 0)::text`,
      count: sql<number>`count(*)::int`,
    })
    .from(salesOrders)
    .where(salesBetween(from, to));
  return { value: Number(row?.value ?? 0), count: row?.count ?? 0 };
}

export async function sumPurchases(
  from: Date,
  to: Date,
): Promise<{ value: number; count: number }> {
  const [row] = await db
    .select({
      value: sql<string>`coalesce(sum(${purchaseOrders.total}), 0)::text`,
      count: sql<number>`count(*)::int`,
    })
    .from(purchaseOrders)
    .where(purchasesBetween(from, to));
  return { value: Number(row?.value ?? 0), count: row?.count ?? 0 };
}

/** Daily totals inside the range — the series behind the KPI sparklines. */
export async function dailySales(from: Date, to: Date): Promise<Map<string, number>> {
  const day = sql`date_trunc('day', ${salesOrders.orderDate})`;
  const rows = await db
    .select({
      day: sql<string>`to_char(${day}, 'YYYY-MM-DD')`,
      value: sql<string>`coalesce(sum(${salesOrders.total}), 0)::text`,
    })
    .from(salesOrders)
    .where(salesBetween(from, to))
    .groupBy(day);
  return new Map(rows.map((r) => [r.day, Number(r.value)]));
}

export async function dailyPurchases(from: Date, to: Date): Promise<Map<string, number>> {
  const day = sql`date_trunc('day', ${purchaseOrders.orderDate})`;
  const rows = await db
    .select({
      day: sql<string>`to_char(${day}, 'YYYY-MM-DD')`,
      value: sql<string>`coalesce(sum(${purchaseOrders.total}), 0)::text`,
    })
    .from(purchaseOrders)
    .where(purchasesBetween(from, to))
    .groupBy(day);
  return new Map(rows.map((r) => [r.day, Number(r.value)]));
}

export async function monthlySales(from: Date): Promise<Map<string, number>> {
  const bucket = sql`date_trunc('month', ${salesOrders.orderDate})`;
  const rows = await db
    .select({
      month: sql<string>`to_char(${bucket}, 'YYYY-MM')`,
      value: sql<string>`coalesce(sum(${salesOrders.total}), 0)::text`,
    })
    .from(salesOrders)
    .where(
      and(
        isNull(salesOrders.deletedAt),
        inArray(salesOrders.status, SALES_COUNTED),
        gte(salesOrders.orderDate, from),
      ),
    )
    .groupBy(bucket);
  return new Map(rows.map((r) => [r.month, Number(r.value)]));
}

export async function monthlyPurchases(from: Date): Promise<Map<string, number>> {
  const bucket = sql`date_trunc('month', ${purchaseOrders.orderDate})`;
  const rows = await db
    .select({
      month: sql<string>`to_char(${bucket}, 'YYYY-MM')`,
      value: sql<string>`coalesce(sum(${purchaseOrders.total}), 0)::text`,
    })
    .from(purchaseOrders)
    .where(
      and(
        isNull(purchaseOrders.deletedAt),
        inArray(purchaseOrders.status, PURCHASES_COUNTED),
        gte(purchaseOrders.orderDate, from),
      ),
    )
    .groupBy(bucket);
  return new Map(rows.map((r) => [r.month, Number(r.value)]));
}

export async function salesPipeline(): Promise<
  Array<{ status: string; count: number; value: number }>
> {
  const rows = await db
    .select({
      status: salesOrders.status,
      count: sql<number>`count(*)::int`,
      value: sql<string>`coalesce(sum(${salesOrders.total}), 0)::text`,
    })
    .from(salesOrders)
    .where(isNull(salesOrders.deletedAt))
    .groupBy(salesOrders.status);
  return rows.map((r) => ({ status: r.status, count: r.count, value: Number(r.value) }));
}

export async function countOpenSalesOrders(): Promise<{ open: number; overdue: number }> {
  const [row] = await db
    .select({
      open: sql<number>`count(*)::int`,
      overdue: sql<number>`count(*) filter (where ${salesOrders.expectedDeliveryDate} < now())::int`,
    })
    .from(salesOrders)
    .where(and(isNull(salesOrders.deletedAt), inArray(salesOrders.status, SALES_OPEN)));
  return { open: row?.open ?? 0, overdue: row?.overdue ?? 0 };
}

export async function topProducts(
  from: Date,
  to: Date,
  limit: number,
): Promise<
  Array<{
    productId: string;
    name: string;
    sku: string;
    imageUrl: string | null;
    quantity: number;
    value: number;
  }>
> {
  const value = sql<string>`coalesce(sum(${salesOrderItems.lineTotal}), 0)`;
  const rows = await db
    .select({
      productId: products.id,
      name: products.name,
      sku: products.sku,
      imageUrl: products.imageUrl,
      quantity: sql<number>`coalesce(sum(${salesOrderItems.quantityOrdered}), 0)::int`,
      value: sql<string>`${value}::text`,
    })
    .from(salesOrderItems)
    .innerJoin(salesOrders, eq(salesOrderItems.salesOrderId, salesOrders.id))
    .innerJoin(products, eq(salesOrderItems.productId, products.id))
    .where(salesBetween(from, to))
    .groupBy(products.id, products.name, products.sku, products.imageUrl)
    .orderBy(desc(value))
    .limit(limit);
  return rows.map((r) => ({ ...r, value: Number(r.value) }));
}

/**
 * Per-product stock on hand across all warehouses. Everything stock-related
 * (status donut, low-stock list, counts) is derived from this one shape.
 */
const stockPerProduct = db
  .select({
    productId: products.id,
    name: products.name,
    sku: products.sku,
    imageUrl: products.imageUrl,
    reorderLevel: products.reorderLevel,
    onHand: sql<number>`coalesce(sum(${inventory.quantity}), 0)::int`.as("on_hand"),
  })
  .from(products)
  .leftJoin(inventory, eq(inventory.productId, products.id))
  .where(
    and(isNull(products.deletedAt), eq(products.isActive, true), eq(products.trackInventory, true)),
  )
  .groupBy(products.id, products.name, products.sku, products.imageUrl, products.reorderLevel)
  .as("stock_per_product");

export async function stockStatus(): Promise<
  Array<{ bucket: "out_of_stock" | "low_stock" | "in_stock"; productCount: number; units: number }>
> {
  const bucket = sql<"out_of_stock" | "low_stock" | "in_stock">`
    case
      when ${stockPerProduct.onHand} <= 0 then 'out_of_stock'
      when ${stockPerProduct.reorderLevel} > 0 and ${stockPerProduct.onHand} <= ${stockPerProduct.reorderLevel} then 'low_stock'
      else 'in_stock'
    end`;
  const rows = await db
    .select({
      bucket,
      productCount: sql<number>`count(*)::int`,
      units: sql<number>`coalesce(sum(${stockPerProduct.onHand}), 0)::int`,
    })
    .from(stockPerProduct)
    .groupBy(bucket);
  return rows;
}

export async function lowStockProducts(limit: number): Promise<
  Array<{
    productId: string;
    name: string;
    sku: string;
    imageUrl: string | null;
    onHand: number;
    reorderLevel: number;
  }>
> {
  return db
    .select({
      productId: stockPerProduct.productId,
      name: stockPerProduct.name,
      sku: stockPerProduct.sku,
      imageUrl: stockPerProduct.imageUrl,
      onHand: stockPerProduct.onHand,
      reorderLevel: stockPerProduct.reorderLevel,
    })
    .from(stockPerProduct)
    .where(
      and(
        sql`${stockPerProduct.reorderLevel} > 0`,
        lte(stockPerProduct.onHand, stockPerProduct.reorderLevel),
      ),
    )
    .orderBy(stockPerProduct.onHand)
    .limit(limit);
}

export async function recentMovements(limit: number): Promise<
  Array<{
    id: string;
    movementNumber: string;
    type: string;
    quantity: number;
    productName: string | null;
    warehouseName: string | null;
    referenceNumber: string | null;
    createdAt: Date;
  }>
> {
  return db
    .select({
      id: stockMovements.id,
      movementNumber: stockMovements.movementNumber,
      type: stockMovements.type,
      quantity: stockMovements.quantity,
      productName: products.name,
      warehouseName: warehouses.name,
      referenceNumber: stockMovements.referenceNumber,
      createdAt: stockMovements.createdAt,
    })
    .from(stockMovements)
    .leftJoin(products, eq(stockMovements.productId, products.id))
    .leftJoin(warehouses, eq(stockMovements.warehouseId, warehouses.id))
    .orderBy(desc(stockMovements.createdAt))
    .limit(limit);
}
