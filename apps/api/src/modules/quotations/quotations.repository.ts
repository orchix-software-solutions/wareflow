import {
  and,
  asc,
  desc,
  eq,
  getTableColumns,
  gte,
  ilike,
  isNull,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import {
  db,
  quotations,
  quotationItems,
  customers,
  products,
  type Quotation,
  type NewQuotation,
  type QuotationItem,
  type NewQuotationItem,
} from "@wareflow/db";
import { users } from "@wareflow/db";

export type QuotationWithNames = Quotation & {
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  customerCompany: string | null;
  salesPersonName: string | null;
};

export type QuotationItemWithProduct = QuotationItem & {
  productName: string | null;
};

// alias for sales person join — users table is joined twice (sales person)
const salesPerson = users;

const selection = {
  ...getTableColumns(quotations),
  customerName: customers.name,
  customerEmail: customers.email,
  customerPhone: customers.phone,
  customerCompany: customers.company,
  salesPersonName: sql<
    string | null
  >`concat(${salesPerson.firstName}, ' ', ${salesPerson.lastName})`,
};

function withJoins<T extends ReturnType<typeof db.select>>(q: T) {
  return q
    .from(quotations)
    .leftJoin(customers, eq(quotations.customerId, customers.id))
    .leftJoin(salesPerson, eq(quotations.salesPersonId, salesPerson.id));
}

export interface ListQuotationsArgs {
  page: number;
  limit: number;
  search?: string;
  status?: string;
  customerId?: string;
  salesPersonId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  sort?: string;
  order: "asc" | "desc";
}

const SORT_COLUMNS = {
  quotationnumber: quotations.quotationNumber,
  issuedate: quotations.issueDate,
  total: quotations.total,
  updatedat: quotations.updatedAt,
} as const;

function buildListWhere(args: ListQuotationsArgs): SQL | undefined {
  const conditions: SQL[] = [isNull(quotations.deletedAt)];

  if (args.search) {
    conditions.push(
      or(
        ilike(quotations.quotationNumber, `%${args.search}%`),
        ilike(customers.name, `%${args.search}%`),
      ) as SQL,
    );
  }
  if (args.status) conditions.push(eq(quotations.status, args.status as Quotation["status"]));
  if (args.customerId) conditions.push(eq(quotations.customerId, args.customerId));
  if (args.salesPersonId) conditions.push(eq(quotations.salesPersonId, args.salesPersonId));
  if (args.dateFrom)
    conditions.push(gte(quotations.issueDate, args.dateFrom.toISOString().slice(0, 10)));
  if (args.dateTo)
    conditions.push(lte(quotations.issueDate, args.dateTo.toISOString().slice(0, 10)));

  return and(...conditions);
}

export interface QuotationSummary {
  totalQuotations: number;
  draft: number;
  sent: number;
  accepted: number;
  totalValue: number;
}

export async function listQuotations(args: ListQuotationsArgs): Promise<{
  rows: QuotationWithNames[];
  total: number;
  summary: QuotationSummary;
}> {
  const where = buildListWhere(args);
  const sortColumn = SORT_COLUMNS[args.sort as keyof typeof SORT_COLUMNS] ?? quotations.updatedAt;
  const orderBy = args.order === "asc" ? asc(sortColumn) : desc(sortColumn);

  const rows = (await withJoins(db.select(selection))
    .where(where)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset((args.page - 1) * args.limit)) as QuotationWithNames[];

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(quotations)
    .where(where);

  // Summary counts over the full unfiltered non-deleted set (for dashboard tiles)
  const baseWhere = isNull(quotations.deletedAt);
  const [summaryRow] = await db
    .select({
      totalQuotations: sql<number>`count(*)::int`,
      draft: sql<number>`count(*) filter (where ${quotations.status} = 'draft')::int`,
      sent: sql<number>`count(*) filter (where ${quotations.status} = 'sent')::int`,
      accepted: sql<number>`count(*) filter (where ${quotations.status} = 'accepted')::int`,
      totalValue: sql<number>`coalesce(sum(${quotations.total}::numeric), 0)`,
    })
    .from(quotations)
    .where(baseWhere);

  return {
    rows,
    total: countRow?.count ?? 0,
    summary: {
      totalQuotations: summaryRow?.totalQuotations ?? 0,
      draft: summaryRow?.draft ?? 0,
      sent: summaryRow?.sent ?? 0,
      accepted: summaryRow?.accepted ?? 0,
      totalValue: Number(summaryRow?.totalValue ?? 0),
    },
  };
}

export async function findQuotationById(id: string): Promise<QuotationWithNames | undefined> {
  const rows = (await withJoins(db.select(selection)).where(
    and(eq(quotations.id, id), isNull(quotations.deletedAt)),
  )) as QuotationWithNames[];
  return rows[0];
}

export async function findItemsForQuotation(
  quotationId: string,
): Promise<QuotationItemWithProduct[]> {
  const rows = await db
    .select({
      ...getTableColumns(quotationItems),
      productName: products.name,
    })
    .from(quotationItems)
    .leftJoin(products, eq(quotationItems.productId, products.id))
    .where(eq(quotationItems.quotationId, quotationId))
    .orderBy(asc(quotationItems.createdAt));
  return rows as QuotationItemWithProduct[];
}

export async function insertQuotationWithItems(
  header: NewQuotation,
  items: Omit<NewQuotationItem, "quotationId">[],
): Promise<Quotation> {
  return db.transaction(async (tx) => {
    const [quotation] = await tx.insert(quotations).values(header).returning();
    if (!quotation) throw new Error("Failed to create quotation");

    if (items.length > 0) {
      await tx
        .insert(quotationItems)
        .values(items.map((item) => ({ ...item, quotationId: quotation.id })));
    }

    return quotation;
  });
}

export async function updateQuotation(
  id: string,
  headerChanges: Partial<NewQuotation>,
  items?: Omit<NewQuotationItem, "quotationId">[],
): Promise<Quotation | undefined> {
  return db.transaction(async (tx) => {
    const [quotation] = await tx
      .update(quotations)
      .set({ ...headerChanges, updatedAt: new Date() })
      .where(eq(quotations.id, id))
      .returning();

    if (items !== undefined) {
      await tx.delete(quotationItems).where(eq(quotationItems.quotationId, id));
      if (items.length > 0) {
        await tx.insert(quotationItems).values(items.map((item) => ({ ...item, quotationId: id })));
      }
    }

    return quotation;
  });
}

export async function softDeleteQuotation(id: string): Promise<void> {
  const now = new Date();
  await db.update(quotations).set({ deletedAt: now, updatedAt: now }).where(eq(quotations.id, id));
}
