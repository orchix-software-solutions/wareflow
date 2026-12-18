import { and, asc, desc, eq, ilike, inArray, isNull, ne, sql, type SQL } from "drizzle-orm";
import { db, productTypes, products, type ProductType, type NewProductType } from "@wareflow/db";

export interface ListProductTypesArgs {
  page: number;
  limit: number;
  search?: string;
  status?: "active" | "inactive";
  sort?: string;
  order: "asc" | "desc";
}

const SORT_COLUMNS = {
  name: productTypes.name,
  status: productTypes.isActive,
  createdat: productTypes.createdAt,
  updatedat: productTypes.updatedAt,
} as const;

function buildListWhere(args: ListProductTypesArgs): SQL | undefined {
  const conditions: SQL[] = [isNull(productTypes.deletedAt)];

  if (args.search) {
    conditions.push(ilike(productTypes.name, `%${args.search}%`));
  }
  if (args.status) {
    conditions.push(eq(productTypes.isActive, args.status === "active"));
  }

  return and(...conditions);
}

export async function listProductTypes(
  args: ListProductTypesArgs,
): Promise<{ rows: ProductType[]; total: number }> {
  const where = buildListWhere(args);
  const sortColumn = SORT_COLUMNS[args.sort as keyof typeof SORT_COLUMNS] ?? productTypes.createdAt;
  const orderBy = args.order === "asc" ? asc(sortColumn) : desc(sortColumn);

  const rows = await db
    .select()
    .from(productTypes)
    .where(where)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset((args.page - 1) * args.limit);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(productTypes)
    .where(where);

  return { rows, total: countRow?.count ?? 0 };
}

export async function findProductTypeById(id: string): Promise<ProductType | undefined> {
  return db.query.productTypes.findFirst({
    where: and(eq(productTypes.id, id), isNull(productTypes.deletedAt)),
  });
}

/** Finds a non-deleted product type with a matching name (case-insensitive), optionally excluding one id. */
export async function findProductTypeByName(
  name: string,
  excludeId?: string,
): Promise<ProductType | undefined> {
  const conditions: SQL[] = [
    isNull(productTypes.deletedAt),
    sql`lower(${productTypes.name}) = lower(${name})`,
  ];
  if (excludeId) {
    conditions.push(ne(productTypes.id, excludeId));
  }
  return db.query.productTypes.findFirst({ where: and(...conditions) });
}

/** Number of non-deleted products currently assigned to a product type — backs the list "Products Count" column and the delete guard. */
export async function countProductsForType(productTypeId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(and(eq(products.productTypeId, productTypeId), isNull(products.deletedAt)));
  return row?.count ?? 0;
}

/** Products count per product type in one aggregate query, for the list endpoint. */
export async function countProductsForTypes(
  productTypeIds: string[],
): Promise<Map<string, number>> {
  if (productTypeIds.length === 0) return new Map();
  const rows = await db
    .select({ productTypeId: products.productTypeId, count: sql<number>`count(*)::int` })
    .from(products)
    .where(and(isNull(products.deletedAt), inArray(products.productTypeId, productTypeIds)))
    .groupBy(products.productTypeId);
  return new Map(
    rows.filter((r) => r.productTypeId !== null).map((r) => [r.productTypeId as string, r.count]),
  );
}

export async function insertProductType(data: NewProductType): Promise<ProductType> {
  const [productType] = await db.insert(productTypes).values(data).returning();
  return productType as ProductType;
}

export async function updateProductType(
  id: string,
  data: Partial<NewProductType>,
): Promise<ProductType | undefined> {
  const [productType] = await db
    .update(productTypes)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(productTypes.id, id))
    .returning();
  return productType;
}

export async function softDeleteProductType(id: string): Promise<void> {
  const now = new Date();
  await db
    .update(productTypes)
    .set({ deletedAt: now, updatedAt: now })
    .where(eq(productTypes.id, id));
}
