import {
  and,
  asc,
  desc,
  eq,
  getTableColumns,
  ilike,
  inArray,
  isNull,
  sql,
  type SQL,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import {
  db,
  products,
  units,
  productTypes,
  warehouses,
  suppliers,
  inventory,
  productSuppliers,
  productAttachments,
  type Product,
  type NewProduct,
  type NewInventory,
  type ProductSupplier,
  type NewProductSupplier,
  type ProductAttachment,
  type NewProductAttachment,
  type ItemCategory,
} from "@wareflow/db";

const purchaseUnits = alias(units, "purchase_units");
const salesUnits = alias(units, "sales_units");
const manufacturingUnits = alias(units, "manufacturing_units");

export type ProductWithNames = Product & {
  unitName: string | null;
  productTypeName: string | null;
  warehouseName: string | null;
  supplierName: string | null;
  purchaseUnitName: string | null;
  salesUnitName: string | null;
  manufacturingUnitName: string | null;
};

const selection = {
  ...getTableColumns(products),
  unitName: units.name,
  productTypeName: productTypes.name,
  warehouseName: warehouses.name,
  supplierName: suppliers.name,
  purchaseUnitName: purchaseUnits.name,
  salesUnitName: salesUnits.name,
  manufacturingUnitName: manufacturingUnits.name,
};

function withJoins<T extends ReturnType<typeof db.select>>(q: T) {
  return q
    .from(products)
    .leftJoin(units, eq(products.unitId, units.id))
    .leftJoin(productTypes, eq(products.productTypeId, productTypes.id))
    .leftJoin(warehouses, eq(products.warehouseId, warehouses.id))
    .leftJoin(suppliers, eq(products.defaultSupplierId, suppliers.id))
    .leftJoin(purchaseUnits, eq(products.purchaseUnitId, purchaseUnits.id))
    .leftJoin(salesUnits, eq(products.salesUnitId, salesUnits.id))
    .leftJoin(manufacturingUnits, eq(products.manufacturingUnitId, manufacturingUnits.id));
}

export interface ListProductsArgs {
  page: number;
  limit: number;
  search?: string;
  status?: "active" | "inactive";
  warehouseId?: string;
  productTypeId?: string;
  itemCategory?: ItemCategory[];
  sort?: string;
  order: "asc" | "desc";
}

const SORT_COLUMNS = {
  name: products.name,
  sku: products.sku,
  status: products.isActive,
  createdat: products.createdAt,
  updatedat: products.updatedAt,
} as const;

function buildListWhere(args: ListProductsArgs): SQL | undefined {
  const conditions: SQL[] = [isNull(products.deletedAt)];

  if (args.search) {
    conditions.push(
      sql`(${ilike(products.name, `%${args.search}%`)} OR ${ilike(products.sku, `%${args.search}%`)} OR ${ilike(products.code, `%${args.search}%`)} OR ${ilike(products.barcode, `%${args.search}%`)})`,
    );
  }
  if (args.status) conditions.push(eq(products.isActive, args.status === "active"));
  if (args.warehouseId) conditions.push(eq(products.warehouseId, args.warehouseId));
  if (args.productTypeId) conditions.push(eq(products.productTypeId, args.productTypeId));
  if (args.itemCategory && args.itemCategory.length > 0) {
    conditions.push(inArray(products.itemCategory, args.itemCategory));
  }

  return and(...conditions);
}

export async function listProducts(
  args: ListProductsArgs,
): Promise<{ rows: ProductWithNames[]; total: number }> {
  const where = buildListWhere(args);
  const sortColumn = SORT_COLUMNS[args.sort as keyof typeof SORT_COLUMNS] ?? products.createdAt;
  const orderBy = args.order === "asc" ? asc(sortColumn) : desc(sortColumn);

  const rows = (await withJoins(db.select(selection))
    .where(where)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset((args.page - 1) * args.limit)) as ProductWithNames[];

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(where);

  return { rows, total: countRow?.count ?? 0 };
}

export async function findProductById(id: string): Promise<ProductWithNames | undefined> {
  const rows = (await withJoins(db.select(selection)).where(
    and(eq(products.id, id), isNull(products.deletedAt)),
  )) as ProductWithNames[];
  return rows[0];
}

export async function findProductBySku(
  sku: string,
  excludeId?: string,
): Promise<Product | undefined> {
  const conditions: SQL[] = [
    isNull(products.deletedAt),
    sql`lower(${products.sku}) = lower(${sku})`,
  ];
  if (excludeId) conditions.push(sql`${products.id} <> ${excludeId}`);
  return db.query.products.findFirst({ where: and(...conditions) });
}

/** On-hand stock summed per product across its warehouses. */
export async function getStockByProduct(productIds: string[]): Promise<Map<string, number>> {
  if (productIds.length === 0) return new Map();
  const rows = await db
    .select({
      productId: inventory.productId,
      total: sql<number>`coalesce(sum(${inventory.quantity}), 0)::int`,
    })
    .from(inventory)
    .where(inArray(inventory.productId, productIds))
    .groupBy(inventory.productId);
  return new Map(rows.map((r) => [r.productId, r.total]));
}

export async function insertProduct(data: NewProduct): Promise<Product> {
  const [product] = await db.insert(products).values(data).returning();
  return product as Product;
}

export async function updateProduct(
  id: string,
  data: Partial<NewProduct>,
): Promise<Product | undefined> {
  const [product] = await db
    .update(products)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning();
  return product;
}

export async function softDeleteProduct(id: string): Promise<void> {
  const now = new Date();
  await db.update(products).set({ deletedAt: now, updatedAt: now }).where(eq(products.id, id));
}

export async function upsertInventory(data: NewInventory): Promise<void> {
  await db
    .insert(inventory)
    .values(data)
    .onConflictDoUpdate({
      target: [inventory.organizationId, inventory.productId, inventory.warehouseId],
      set: { quantity: data.quantity ?? 0, updatedAt: new Date() },
    });
}

// ── Product Suppliers ──────────────────────────────────────────────────────

const supplierPurchaseUnits = alias(units, "supplier_purchase_units");

export type ProductSupplierWithNames = ProductSupplier & {
  supplierName: string;
  purchaseUnitName: string | null;
};

export async function getProductSuppliers(productId: string): Promise<ProductSupplierWithNames[]> {
  return db
    .select({
      ...getTableColumns(productSuppliers),
      supplierName: suppliers.name,
      purchaseUnitName: supplierPurchaseUnits.name,
    })
    .from(productSuppliers)
    .leftJoin(suppliers, eq(productSuppliers.supplierId, suppliers.id))
    .leftJoin(supplierPurchaseUnits, eq(productSuppliers.purchaseUnitId, supplierPurchaseUnits.id))
    .where(eq(productSuppliers.productId, productId))
    .orderBy(asc(productSuppliers.sortOrder)) as Promise<ProductSupplierWithNames[]>;
}

export async function replaceProductSuppliers(
  productId: string,
  rows: NewProductSupplier[],
): Promise<void> {
  await db.delete(productSuppliers).where(eq(productSuppliers.productId, productId));
  if (rows.length > 0) {
    await db.insert(productSuppliers).values(rows);
  }
}

// ── Product Attachments ────────────────────────────────────────────────────

export async function getProductAttachments(productId: string): Promise<ProductAttachment[]> {
  return db
    .select()
    .from(productAttachments)
    .where(eq(productAttachments.productId, productId))
    .orderBy(asc(productAttachments.sortOrder));
}

export async function insertProductAttachment(
  data: NewProductAttachment,
): Promise<ProductAttachment> {
  const [row] = await db.insert(productAttachments).values(data).returning();
  return row as ProductAttachment;
}

export async function deleteProductAttachment(id: string): Promise<void> {
  await db.delete(productAttachments).where(eq(productAttachments.id, id));
}
