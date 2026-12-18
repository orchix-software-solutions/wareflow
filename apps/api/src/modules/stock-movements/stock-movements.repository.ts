import { and, asc, desc, eq, gte, ilike, lte, sql, type SQL } from "drizzle-orm";
import { db, stockMovements, products, warehouses, users, inventory } from "@wareflow/db";
import type { StockMovementsQuery } from "./stock-movements.validator";
import type {
  StockMovementRow,
  StockMovementSummary,
  StockMovementDetail,
  MovementType,
  ReferenceType,
} from "./stock-movements.types";

const SORT_COLUMNS = {
  datetime: stockMovements.createdAt,
  quantity: stockMovements.quantity,
  type: stockMovements.type,
  product: products.name,
  warehouse: warehouses.name,
} as const;

function buildWhere(args: StockMovementsQuery): SQL | undefined {
  const conditions: SQL[] = [];

  if (args.search) {
    conditions.push(
      sql`(${ilike(products.name, `%${args.search}%`)} OR ${ilike(products.code, `%${args.search}%`)} OR ${ilike(products.sku, `%${args.search}%`)} OR ${ilike(products.barcode, `%${args.search}%`)} OR ${ilike(stockMovements.referenceNumber, `%${args.search}%`)})`,
    );
  }
  if (args.warehouseId) conditions.push(eq(stockMovements.warehouseId, args.warehouseId));
  if (args.productId) conditions.push(eq(stockMovements.productId, args.productId));
  if (args.type) conditions.push(eq(stockMovements.type, args.type));
  if (args.userId) conditions.push(eq(stockMovements.createdBy, args.userId));
  if (args.dateFrom) conditions.push(gte(stockMovements.createdAt, args.dateFrom));
  if (args.dateTo) conditions.push(lte(stockMovements.createdAt, args.dateTo));

  return conditions.length ? and(...conditions) : undefined;
}

export async function listMovements(
  args: StockMovementsQuery,
): Promise<{ rows: StockMovementRow[]; total: number; summary: StockMovementSummary }> {
  const where = buildWhere(args);
  const sortCol =
    SORT_COLUMNS[args.sort?.toLowerCase() as keyof typeof SORT_COLUMNS] ?? stockMovements.createdAt;
  const orderBy = args.order === "asc" ? asc(sortCol) : desc(sortCol);
  const offset = (args.page - 1) * args.limit;

  const rawRows = await db
    .select({
      id: stockMovements.id,
      movementNumber: stockMovements.movementNumber,
      createdAt: stockMovements.createdAt,
      productId: stockMovements.productId,
      productName: products.name,
      productCode: products.code,
      sku: products.sku,
      barcode: products.barcode,
      imageUrl: products.imageUrl,
      warehouseId: stockMovements.warehouseId,
      warehouseName: warehouses.name,
      type: stockMovements.type,
      quantity: stockMovements.quantity,
      referenceType: stockMovements.referenceType,
      referenceId: stockMovements.referenceId,
      referenceNumber: stockMovements.referenceNumber,
      userId: stockMovements.createdBy,
      firstName: users.firstName,
      lastName: users.lastName,
      note: stockMovements.note,
    })
    .from(stockMovements)
    .innerJoin(products, eq(stockMovements.productId, products.id))
    .innerJoin(warehouses, eq(stockMovements.warehouseId, warehouses.id))
    .leftJoin(users, eq(stockMovements.createdBy, users.id))
    .where(where)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset(offset);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(stockMovements)
    .innerJoin(products, eq(stockMovements.productId, products.id))
    .where(where);

  const [summaryRow] = await db
    .select({
      totalMovements: sql<number>`count(*)::int`,
      incomingStock: sql<number>`coalesce(sum(${stockMovements.quantity}) filter (where ${stockMovements.quantity} > 0), 0)::int`,
      outgoingStock: sql<number>`abs(coalesce(sum(${stockMovements.quantity}) filter (where ${stockMovements.quantity} < 0), 0))::int`,
      todaysMovements: sql<number>`count(*) filter (where ${stockMovements.createdAt}::date = current_date)::int`,
    })
    .from(stockMovements)
    .innerJoin(products, eq(stockMovements.productId, products.id))
    .where(where);

  const rows: StockMovementRow[] = rawRows.map((r) => ({
    id: r.id,
    movementNumber: r.movementNumber,
    createdAt: r.createdAt.toISOString(),
    productId: r.productId,
    productName: r.productName,
    productCode: r.productCode ?? null,
    sku: r.sku,
    barcode: r.barcode ?? null,
    imageUrl: r.imageUrl ?? null,
    warehouseId: r.warehouseId,
    warehouseName: r.warehouseName ?? "",
    type: r.type as MovementType,
    quantity: r.quantity,
    referenceType: r.referenceType as ReferenceType,
    referenceId: r.referenceId ?? null,
    referenceNumber: r.referenceNumber ?? null,
    userId: r.userId ?? null,
    userName: r.firstName ? `${r.firstName} ${r.lastName}`.trim() : null,
    note: r.note ?? null,
  }));

  const summary: StockMovementSummary = {
    totalMovements: summaryRow?.totalMovements ?? 0,
    incomingStock: summaryRow?.incomingStock ?? 0,
    outgoingStock: summaryRow?.outgoingStock ?? 0,
    todaysMovements: summaryRow?.todaysMovements ?? 0,
  };

  return { rows, total: countRow?.count ?? 0, summary };
}

export async function getMovementById(id: string): Promise<StockMovementDetail | null> {
  const [r] = await db
    .select({
      id: stockMovements.id,
      movementNumber: stockMovements.movementNumber,
      createdAt: stockMovements.createdAt,
      productId: stockMovements.productId,
      productName: products.name,
      productCode: products.code,
      sku: products.sku,
      barcode: products.barcode,
      imageUrl: products.imageUrl,
      warehouseId: stockMovements.warehouseId,
      warehouseName: warehouses.name,
      type: stockMovements.type,
      quantity: stockMovements.quantity,
      referenceType: stockMovements.referenceType,
      referenceId: stockMovements.referenceId,
      referenceNumber: stockMovements.referenceNumber,
      userId: stockMovements.createdBy,
      firstName: users.firstName,
      lastName: users.lastName,
      note: stockMovements.note,
      currentStock: inventory.quantity,
    })
    .from(stockMovements)
    .innerJoin(products, eq(stockMovements.productId, products.id))
    .innerJoin(warehouses, eq(stockMovements.warehouseId, warehouses.id))
    .leftJoin(users, eq(stockMovements.createdBy, users.id))
    .leftJoin(
      inventory,
      and(
        eq(inventory.productId, stockMovements.productId),
        eq(inventory.warehouseId, stockMovements.warehouseId),
      ),
    )
    .where(eq(stockMovements.id, id));

  if (!r) return null;

  return {
    id: r.id,
    movementNumber: r.movementNumber,
    createdAt: r.createdAt.toISOString(),
    productId: r.productId,
    productName: r.productName,
    productCode: r.productCode ?? null,
    sku: r.sku,
    barcode: r.barcode ?? null,
    imageUrl: r.imageUrl ?? null,
    warehouseId: r.warehouseId,
    warehouseName: r.warehouseName ?? "",
    type: r.type as MovementType,
    quantity: r.quantity,
    referenceType: r.referenceType as ReferenceType,
    referenceId: r.referenceId ?? null,
    referenceNumber: r.referenceNumber ?? null,
    userId: r.userId ?? null,
    userName: r.firstName ? `${r.firstName} ${r.lastName}`.trim() : null,
    note: r.note ?? null,
    currentStock: r.currentStock ?? 0,
  };
}
