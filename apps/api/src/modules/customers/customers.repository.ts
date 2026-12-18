import { and, asc, desc, eq, ilike, sql, type SQL } from "drizzle-orm";
import { db, customers, type Customer, type NewCustomer } from "@wareflow/db";

export interface ListCustomersArgs {
  page: number;
  limit: number;
  search?: string;
  status?: "active" | "inactive";
  sort?: string;
  order: "asc" | "desc";
}

const SORT_COLUMNS = {
  name: customers.name,
  createdat: customers.createdAt,
  updatedat: customers.updatedAt,
} as const;

function buildListWhere(args: ListCustomersArgs): SQL | undefined {
  const conditions: SQL[] = [];

  if (args.search) {
    conditions.push(
      sql`(${ilike(customers.name, `%${args.search}%`)} OR ${ilike(customers.email, `%${args.search}%`)} OR ${ilike(customers.phone, `%${args.search}%`)})`,
    );
  }
  if (args.status) {
    conditions.push(eq(customers.isActive, args.status === "active"));
  }

  return conditions.length ? and(...conditions) : undefined;
}

export async function listCustomers(
  args: ListCustomersArgs,
): Promise<{ rows: Customer[]; total: number }> {
  const where = buildListWhere(args);
  const sortColumn = SORT_COLUMNS[args.sort as keyof typeof SORT_COLUMNS] ?? customers.updatedAt;
  const orderBy = args.order === "asc" ? asc(sortColumn) : desc(sortColumn);

  const rows = await db
    .select()
    .from(customers)
    .where(where)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset((args.page - 1) * args.limit);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(customers)
    .where(where);

  return { rows, total: countRow?.count ?? 0 };
}

export async function findCustomerById(id: string): Promise<Customer | undefined> {
  return db.query.customers.findFirst({ where: eq(customers.id, id) });
}

export async function insertCustomer(data: NewCustomer): Promise<Customer> {
  const [customer] = await db.insert(customers).values(data).returning();
  return customer as Customer;
}

export async function updateCustomerRecord(
  id: string,
  data: Partial<NewCustomer>,
): Promise<Customer | undefined> {
  const [customer] = await db
    .update(customers)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(customers.id, id))
    .returning();
  return customer;
}

export async function deleteCustomerRecord(id: string): Promise<void> {
  await db.delete(customers).where(eq(customers.id, id));
}
