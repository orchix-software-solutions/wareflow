import { and, asc, desc, eq, ilike, isNull, or, sql, type SQL } from "drizzle-orm";
import {
  db,
  webhooks,
  webhookDeliveries,
  type Webhook,
  type NewWebhook,
  type WebhookDelivery,
  type NewWebhookDelivery,
} from "@wareflow/db";

export interface ListWebhooksArgs {
  page: number;
  limit: number;
  search?: string;
  status?: "active" | "inactive";
  events?: string[];
  sort?: string;
  order: "asc" | "desc";
}

const SORT_COLUMNS = {
  name: webhooks.name,
  status: webhooks.isActive,
  lastdelivery: webhooks.lastDeliveryAt,
  createdat: webhooks.createdAt,
  updatedat: webhooks.updatedAt,
} as const;

function buildListWhere(args: ListWebhooksArgs): SQL | undefined {
  const conditions: SQL[] = [isNull(webhooks.deletedAt)];

  if (args.search) {
    const term = `%${args.search}%`;
    conditions.push(or(ilike(webhooks.name, term), ilike(webhooks.url, term)) as SQL);
  }
  if (args.status) {
    conditions.push(eq(webhooks.isActive, args.status === "active"));
  }
  if (args.events && args.events.length > 0) {
    const eventMatches = args.events.map(
      (event) => sql`${webhooks.events} @> ${JSON.stringify([event])}::jsonb`,
    );
    conditions.push(or(...eventMatches) as SQL);
  }

  return and(...conditions);
}

export async function listWebhooks(
  args: ListWebhooksArgs,
): Promise<{ rows: Webhook[]; total: number }> {
  const where = buildListWhere(args);
  const sortColumn = SORT_COLUMNS[args.sort as keyof typeof SORT_COLUMNS] ?? webhooks.updatedAt;
  const orderBy = args.order === "asc" ? asc(sortColumn) : desc(sortColumn);

  const rows = await db
    .select()
    .from(webhooks)
    .where(where)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset((args.page - 1) * args.limit);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(webhooks)
    .where(where);

  return { rows, total: countRow?.count ?? 0 };
}

export async function findWebhookById(id: string): Promise<Webhook | undefined> {
  return db.query.webhooks.findFirst({
    where: and(eq(webhooks.id, id), isNull(webhooks.deletedAt)),
  });
}

/** Active, non-deleted webhooks subscribed to `event` — used by the delivery dispatcher. */
export async function findActiveWebhooksForEvent(event: string): Promise<Webhook[]> {
  return db
    .select()
    .from(webhooks)
    .where(
      and(
        isNull(webhooks.deletedAt),
        eq(webhooks.isActive, true),
        sql`${webhooks.events} @> ${JSON.stringify([event])}::jsonb`,
      ),
    );
}

export async function insertWebhook(data: NewWebhook): Promise<Webhook> {
  const [webhook] = await db.insert(webhooks).values(data).returning();
  return webhook as Webhook;
}

export async function updateWebhook(
  id: string,
  data: Partial<NewWebhook>,
): Promise<Webhook | undefined> {
  const [webhook] = await db
    .update(webhooks)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(webhooks.id, id))
    .returning();
  return webhook;
}

export async function softDeleteWebhook(id: string): Promise<void> {
  const now = new Date();
  await db.update(webhooks).set({ deletedAt: now, updatedAt: now }).where(eq(webhooks.id, id));
}

export async function insertDelivery(data: NewWebhookDelivery): Promise<void> {
  await db.insert(webhookDeliveries).values(data);
}

export async function updateLastDelivery(
  id: string,
  lastDeliveryAt: Date,
  lastResponseCode: number | null,
): Promise<void> {
  await db.update(webhooks).set({ lastDeliveryAt, lastResponseCode }).where(eq(webhooks.id, id));
}

export async function listRecentDeliveries(
  webhookId: string,
  limit = 20,
): Promise<WebhookDelivery[]> {
  return db
    .select()
    .from(webhookDeliveries)
    .where(eq(webhookDeliveries.webhookId, webhookId))
    .orderBy(desc(webhookDeliveries.createdAt))
    .limit(limit);
}
