import { and, asc, desc, eq, getTableColumns, ilike, isNull, sql, type SQL } from "drizzle-orm";
import {
  db,
  boms,
  bomComponents,
  products,
  productTypes,
  units,
  type Bom,
  type NewBom,
  type BomComponent,
  type NewBomComponent,
} from "@wareflow/db";

export type BomWithProduct = Bom & {
  finishedGoodProductName: string | null;
  finishedGoodProductType: string | null;
  componentCount: number;
  totalQuantity: string;
};

export type BomComponentWithNames = BomComponent & {
  rawMaterialProductName: string | null;
  unitName: string | null;
};

const bomSelection = {
  ...getTableColumns(boms),
  finishedGoodProductName: products.name,
  finishedGoodProductType: productTypes.name,
  componentCount: sql<number>`(SELECT count(*) FROM bom_components WHERE bom_components.bom_id = boms.id)::int`,
  totalQuantity: sql<string>`coalesce((SELECT sum(quantity::numeric) FROM bom_components WHERE bom_components.bom_id = boms.id), 0)::text`,
};

export interface ListBomsArgs {
  page: number;
  limit: number;
  search?: string;
  status?: string;
  finishedGoodProductId?: string;
  sort?: string;
  order: "asc" | "desc";
}

const SORT_COLUMNS = {
  bomnumber: boms.bomNumber,
  version: boms.version,
  status: boms.status,
  createdat: boms.createdAt,
  updatedat: boms.updatedAt,
} as const;

function buildListWhere(args: ListBomsArgs): SQL | undefined {
  const conditions: SQL[] = [isNull(boms.deletedAt)];
  if (args.search) {
    conditions.push(
      sql`(${ilike(boms.bomNumber, `%${args.search}%`)} OR ${ilike(products.name, `%${args.search}%`)})`,
    );
  }
  if (args.status) conditions.push(eq(boms.status, args.status));
  if (args.finishedGoodProductId)
    conditions.push(eq(boms.finishedGoodProductId, args.finishedGoodProductId));
  return and(...conditions);
}

export async function listBoms(
  args: ListBomsArgs,
): Promise<{ rows: BomWithProduct[]; total: number }> {
  const where = buildListWhere(args);
  const sortColumn = SORT_COLUMNS[args.sort as keyof typeof SORT_COLUMNS] ?? boms.createdAt;
  const orderBy = args.order === "asc" ? asc(sortColumn) : desc(sortColumn);

  const rows = (await db
    .select(bomSelection)
    .from(boms)
    .leftJoin(products, eq(boms.finishedGoodProductId, products.id))
    .leftJoin(productTypes, eq(products.productTypeId, productTypes.id))
    .where(where)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset((args.page - 1) * args.limit)) as BomWithProduct[];

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(boms)
    .leftJoin(products, eq(boms.finishedGoodProductId, products.id))
    .where(where);

  return { rows, total: countRow?.count ?? 0 };
}

export async function findBomById(id: string): Promise<BomWithProduct | undefined> {
  const rows = (await db
    .select(bomSelection)
    .from(boms)
    .leftJoin(products, eq(boms.finishedGoodProductId, products.id))
    .leftJoin(productTypes, eq(products.productTypeId, productTypes.id))
    .where(and(eq(boms.id, id), isNull(boms.deletedAt)))) as BomWithProduct[];
  return rows[0];
}

export async function findBomByProductAndVersion(
  finishedGoodProductId: string,
  version: string,
  excludeId?: string,
): Promise<Bom | undefined> {
  const conditions: SQL[] = [
    isNull(boms.deletedAt),
    eq(boms.finishedGoodProductId, finishedGoodProductId),
    sql`lower(${boms.version}) = lower(${version})`,
    eq(boms.status, "active"),
  ];
  if (excludeId) conditions.push(sql`${boms.id} <> ${excludeId}`);
  return db.query.boms.findFirst({ where: and(...conditions) });
}

export async function findComponentsForBom(bomId: string): Promise<BomComponentWithNames[]> {
  return db
    .select({
      ...getTableColumns(bomComponents),
      rawMaterialProductName: products.name,
      unitName: units.name,
    })
    .from(bomComponents)
    .leftJoin(products, eq(bomComponents.rawMaterialProductId, products.id))
    .leftJoin(units, eq(bomComponents.unitId, units.id))
    .where(eq(bomComponents.bomId, bomId))
    .orderBy(asc(bomComponents.sortOrder), asc(bomComponents.createdAt)) as Promise<
    BomComponentWithNames[]
  >;
}

export async function insertBom(data: NewBom): Promise<Bom> {
  const [bom] = await db.insert(boms).values(data).returning();
  return bom as Bom;
}

export async function insertComponents(
  bomId: string,
  components: Omit<NewBomComponent, "bomId">[],
): Promise<void> {
  if (components.length === 0) return;
  await db.insert(bomComponents).values(components.map((c) => ({ ...c, bomId })));
}

export async function updateBom(id: string, data: Partial<NewBom>): Promise<Bom | undefined> {
  const [bom] = await db
    .update(boms)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(boms.id, id))
    .returning();
  return bom;
}

export async function deleteComponentsForBom(bomId: string): Promise<void> {
  await db.delete(bomComponents).where(eq(bomComponents.bomId, bomId));
}

export async function softDeleteBom(id: string): Promise<void> {
  const now = new Date();
  await db.update(boms).set({ deletedAt: now, updatedAt: now }).where(eq(boms.id, id));
}
