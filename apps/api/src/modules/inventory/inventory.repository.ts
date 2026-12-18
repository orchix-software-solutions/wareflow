import { and, asc, desc, eq, ilike, isNull, sql, type SQL } from "drizzle-orm";
import { db, inventory, products, units, warehouses } from "@wareflow/db";
import type { StockOverviewQuery } from "./inventory.validator";
import type { StockOverviewRow, StockSummary, ProductStockDetail } from "./inventory.types";

// SQL CASE expression for stock status
const stockStatusExpr = sql<string>`
  CASE
    WHEN ${inventory.quantity} = 0 THEN 'out_of_stock'
    WHEN ${inventory.quantity} <= ${products.reorderLevel} THEN 'low_stock'
    ELSE 'in_stock'
  END
`;

const inventoryValueExpr = sql<string>`(${inventory.quantity} * ${products.costPrice})::numeric`;

const SORT_COLUMNS = {
  name: products.name,
  sku: products.sku,
  availablestock: inventory.quantity,
  inventoryvalue: inventoryValueExpr,
  updatedat: inventory.updatedAt,
} as const;

function buildWhere(args: StockOverviewQuery): SQL | undefined {
  const conditions: SQL[] = [isNull(products.deletedAt)];

  if (args.search) {
    conditions.push(
      sql`(${ilike(products.name, `%${args.search}%`)} OR ${ilike(products.sku, `%${args.search}%`)} OR ${ilike(products.code, `%${args.search}%`)} OR ${ilike(products.barcode, `%${args.search}%`)})`,
    );
  }
  if (args.warehouseId) conditions.push(eq(inventory.warehouseId, args.warehouseId));
  if (args.productStatus) conditions.push(eq(products.isActive, args.productStatus === "active"));

  if (args.stockStatus === "out_of_stock") {
    conditions.push(eq(inventory.quantity, 0));
  } else if (args.stockStatus === "low_stock") {
    conditions.push(
      sql`${inventory.quantity} > 0 AND ${inventory.quantity} <= ${products.reorderLevel}`,
    );
  } else if (args.stockStatus === "in_stock") {
    conditions.push(sql`${inventory.quantity} > ${products.reorderLevel}`);
  }

  return and(...conditions);
}

export async function listStockOverview(
  args: StockOverviewQuery,
): Promise<{ rows: StockOverviewRow[]; total: number; summary: StockSummary }> {
  const where = buildWhere(args);
  const sortCol =
    SORT_COLUMNS[args.sort?.toLowerCase() as keyof typeof SORT_COLUMNS] ?? inventory.updatedAt;
  const orderBy = args.order === "asc" ? asc(sortCol) : desc(sortCol);
  const offset = (args.page - 1) * args.limit;

  const rawRows = await db
    .select({
      id: inventory.id,
      productId: products.id,
      productName: products.name,
      productCode: products.code,
      sku: products.sku,
      barcode: products.barcode,
      imageUrl: products.imageUrl,
      isActive: products.isActive,
      unitId: products.unitId,
      unitName: units.name,
      warehouseId: inventory.warehouseId,
      warehouseName: warehouses.name,
      availableStock: inventory.quantity,
      reorderLevel: products.reorderLevel,
      costPrice: products.costPrice,
      inventoryValue: inventoryValueExpr,
      stockStatus: stockStatusExpr,
      updatedAt: inventory.updatedAt,
    })
    .from(inventory)
    .innerJoin(products, and(eq(inventory.productId, products.id), isNull(products.deletedAt)))
    .leftJoin(units, eq(products.unitId, units.id))
    .innerJoin(warehouses, eq(inventory.warehouseId, warehouses.id))
    .where(where)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset(offset);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(inventory)
    .innerJoin(products, and(eq(inventory.productId, products.id), isNull(products.deletedAt)))
    .where(where);

  const [summaryRow] = await db
    .select({
      totalProducts: sql<number>`count(distinct ${inventory.productId})::int`,
      totalInventoryQuantity: sql<number>`coalesce(sum(${inventory.quantity}), 0)::int`,
      totalInventoryValue: sql<string>`coalesce(sum(${inventoryValueExpr}), 0)::numeric`,
      lowStockCount: sql<number>`count(*) filter (where ${inventory.quantity} > 0 and ${inventory.quantity} <= ${products.reorderLevel})::int`,
      outOfStockCount: sql<number>`count(*) filter (where ${inventory.quantity} = 0)::int`,
    })
    .from(inventory)
    .innerJoin(products, and(eq(inventory.productId, products.id), isNull(products.deletedAt)))
    .where(where);

  const rows: StockOverviewRow[] = rawRows.map((r) => ({
    id: r.id,
    productId: r.productId,
    productName: r.productName,
    productCode: r.productCode ?? null,
    sku: r.sku,
    barcode: r.barcode ?? null,
    imageUrl: r.imageUrl ?? null,
    productStatus: r.isActive ? "active" : "inactive",
    unitId: r.unitId,
    unitName: r.unitName ?? "",
    warehouseId: r.warehouseId,
    warehouseName: r.warehouseName ?? "",
    availableStock: r.availableStock,
    reorderLevel: r.reorderLevel,
    costPrice: Number(r.costPrice),
    inventoryValue: Number(r.inventoryValue),
    stockStatus: r.stockStatus as StockOverviewRow["stockStatus"],
    updatedAt: r.updatedAt.toISOString(),
  }));

  const summary: StockSummary = {
    totalProducts: summaryRow?.totalProducts ?? 0,
    totalInventoryQuantity: summaryRow?.totalInventoryQuantity ?? 0,
    totalInventoryValue: Number(summaryRow?.totalInventoryValue ?? 0),
    lowStockCount: summaryRow?.lowStockCount ?? 0,
    outOfStockCount: summaryRow?.outOfStockCount ?? 0,
  };

  return { rows, total: countRow?.count ?? 0, summary };
}

export async function getProductStockDetail(productId: string): Promise<ProductStockDetail | null> {
  // Get product with joins
  const productRows = await db
    .select({
      id: products.id,
      name: products.name,
      code: products.code,
      sku: products.sku,
      barcode: products.barcode,
      imageUrl: products.imageUrl,
      isActive: products.isActive,
      unitId: products.unitId,
      unitName: units.name,
      unitSymbol: units.shortCode,
      reorderLevel: products.reorderLevel,
      costPrice: products.costPrice,
      sellingPrice: products.sellingPrice,
    })
    .from(products)
    .leftJoin(units, eq(products.unitId, units.id))
    .where(and(eq(products.id, productId), isNull(products.deletedAt)));

  if (productRows.length === 0) return null;
  const p = productRows[0]!;

  // Get all warehouse inventory rows for this product
  const stockRows = await db
    .select({
      warehouseId: inventory.warehouseId,
      warehouseName: warehouses.name,
      availableStock: inventory.quantity,
      reorderLevel: products.reorderLevel,
      inventoryValue: inventoryValueExpr,
      stockStatus: stockStatusExpr,
    })
    .from(inventory)
    .innerJoin(products, eq(inventory.productId, products.id))
    .innerJoin(warehouses, eq(inventory.warehouseId, warehouses.id))
    .where(eq(inventory.productId, productId));

  const warehouseStock = stockRows.map((r) => ({
    warehouseId: r.warehouseId,
    warehouseName: r.warehouseName ?? "",
    availableStock: r.availableStock,
    reorderLevel: r.reorderLevel,
    inventoryValue: Number(r.inventoryValue),
    stockStatus: r.stockStatus as ProductStockDetail["warehouseStock"][0]["stockStatus"],
  }));

  const totalStock = warehouseStock.reduce((s, r) => s + r.availableStock, 0);
  const totalInventoryValue = warehouseStock.reduce((s, r) => s + r.inventoryValue, 0);

  return {
    product: {
      id: p.id,
      name: p.name,
      code: p.code ?? null,
      sku: p.sku,
      barcode: p.barcode ?? null,
      imageUrl: p.imageUrl ?? null,
      productStatus: p.isActive ? "active" : "inactive",
      unitId: p.unitId,
      unitName: p.unitName ?? "",
      unitSymbol: p.unitSymbol ?? null,
      reorderLevel: p.reorderLevel,
      costPrice: Number(p.costPrice),
      sellingPrice: Number(p.sellingPrice),
    },
    warehouseStock,
    summary: {
      totalStock,
      totalInventoryValue,
      warehouseCount: warehouseStock.length,
    },
  };
}

/** Exact barcode/SKU match for handheld scans (search uses ILIKE, which is wrong for scans). */
export async function findProductIdByCode(code: string): Promise<string | null> {
  const [row] = await db
    .select({ id: products.id })
    .from(products)
    .where(
      and(
        isNull(products.deletedAt),
        sql`(${products.barcode} = ${code} OR ${products.sku} = ${code})`,
      ),
    )
    .orderBy(sql`(${products.barcode} = ${code}) DESC`)
    .limit(1);
  return row?.id ?? null;
}

export async function getStockQuantity(productId: string, warehouseId: string): Promise<number> {
  const [row] = await db
    .select({ quantity: inventory.quantity })
    .from(inventory)
    .where(and(eq(inventory.productId, productId), eq(inventory.warehouseId, warehouseId)));
  return row?.quantity ?? 0;
}
