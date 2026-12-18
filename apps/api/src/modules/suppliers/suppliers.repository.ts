import { and, asc, desc, eq, ilike, isNull, sql, type SQL } from "drizzle-orm";
import {
  db,
  suppliers,
  supplierDocuments,
  type Supplier,
  type NewSupplier,
  type SupplierDocument,
  type NewSupplierDocument,
} from "@wareflow/db";

export interface ListSuppliersArgs {
  page: number;
  limit: number;
  search?: string;
  status?: "active" | "inactive";
  paymentTerms?: string;
  sort?: string;
  order: "asc" | "desc";
}

const SORT_COLUMNS = {
  name: suppliers.name,
  status: suppliers.isActive,
  createdat: suppliers.createdAt,
  updatedat: suppliers.updatedAt,
} as const;

function buildListWhere(args: ListSuppliersArgs): SQL | undefined {
  const conditions: SQL[] = [isNull(suppliers.deletedAt)];

  if (args.search) {
    conditions.push(
      sql`(${ilike(suppliers.name, `%${args.search}%`)} OR ${ilike(suppliers.code, `%${args.search}%`)} OR ${ilike(suppliers.email, `%${args.search}%`)} OR ${ilike(suppliers.phone, `%${args.search}%`)})`,
    );
  }
  if (args.status) {
    conditions.push(eq(suppliers.isActive, args.status === "active"));
  }
  if (args.paymentTerms) {
    conditions.push(eq(suppliers.paymentTerms, args.paymentTerms));
  }

  return and(...conditions);
}

export async function listSuppliers(
  args: ListSuppliersArgs,
): Promise<{ rows: Supplier[]; total: number }> {
  const where = buildListWhere(args);
  const sortColumn = SORT_COLUMNS[args.sort as keyof typeof SORT_COLUMNS] ?? suppliers.updatedAt;
  const orderBy = args.order === "asc" ? asc(sortColumn) : desc(sortColumn);

  const rows = await db
    .select()
    .from(suppliers)
    .where(where)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset((args.page - 1) * args.limit);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(suppliers)
    .where(where);

  return { rows, total: countRow?.count ?? 0 };
}

export async function findSupplierById(id: string): Promise<Supplier | undefined> {
  return db.query.suppliers.findFirst({
    where: and(eq(suppliers.id, id), isNull(suppliers.deletedAt)),
  });
}

export async function findDocumentsForSupplier(supplierId: string): Promise<SupplierDocument[]> {
  return db
    .select()
    .from(supplierDocuments)
    .where(eq(supplierDocuments.supplierId, supplierId))
    .orderBy(asc(supplierDocuments.createdAt));
}

export async function findDocumentById(
  supplierId: string,
  documentId: string,
): Promise<SupplierDocument | undefined> {
  return db.query.supplierDocuments.findFirst({
    where: and(eq(supplierDocuments.id, documentId), eq(supplierDocuments.supplierId, supplierId)),
  });
}

export async function insertSupplier(data: NewSupplier): Promise<Supplier> {
  const [supplier] = await db.insert(suppliers).values(data).returning();
  return supplier as Supplier;
}

export async function updateSupplier(
  id: string,
  data: Partial<NewSupplier>,
): Promise<Supplier | undefined> {
  const [supplier] = await db
    .update(suppliers)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(suppliers.id, id))
    .returning();
  return supplier;
}

export async function softDeleteSupplier(id: string): Promise<void> {
  const now = new Date();
  await db.update(suppliers).set({ deletedAt: now, updatedAt: now }).where(eq(suppliers.id, id));
}

export async function insertSupplierDocument(data: NewSupplierDocument): Promise<SupplierDocument> {
  const [doc] = await db.insert(supplierDocuments).values(data).returning();
  return doc as SupplierDocument;
}

export async function deleteSupplierDocument(documentId: string): Promise<void> {
  await db.delete(supplierDocuments).where(eq(supplierDocuments.id, documentId));
}
