import { and, asc, desc, eq, ilike, isNull, ne, or, sql, type SQL } from "drizzle-orm";
import {
  db,
  specificationTemplates,
  specificationTemplateFields,
  type SpecificationTemplate,
  type SpecificationTemplateField,
  type NewSpecificationTemplate,
  type NewSpecificationTemplateField,
  type ItemCategory,
} from "@wareflow/db";

export interface ListTemplatesArgs {
  page: number;
  limit: number;
  search?: string;
  status?: "active" | "inactive";
  itemCategory?: ItemCategory;
  sort?: string;
  order: "asc" | "desc";
}

export interface TemplateWithFields extends SpecificationTemplate {
  fields: SpecificationTemplateField[];
}

export interface TemplateListRow extends SpecificationTemplate {
  totalFields: number;
}

const SORT_COLUMNS = {
  name: specificationTemplates.name,
  status: specificationTemplates.isActive,
  createdat: specificationTemplates.createdAt,
  updatedat: specificationTemplates.updatedAt,
} as const;

function buildListWhere(args: ListTemplatesArgs): SQL | undefined {
  const conditions: SQL[] = [isNull(specificationTemplates.deletedAt)];

  if (args.search) {
    conditions.push(ilike(specificationTemplates.name, `%${args.search}%`));
  }
  if (args.status) {
    conditions.push(eq(specificationTemplates.isActive, args.status === "active"));
  }
  // Match templates tagged to this module, plus untagged (apply-to-any) templates.
  if (args.itemCategory) {
    conditions.push(
      or(
        eq(specificationTemplates.itemCategory, args.itemCategory),
        isNull(specificationTemplates.itemCategory),
      )!,
    );
  }

  return and(...conditions);
}

export async function listTemplates(
  args: ListTemplatesArgs,
): Promise<{ rows: TemplateListRow[]; total: number }> {
  const where = buildListWhere(args);
  const sortColumn =
    SORT_COLUMNS[args.sort as keyof typeof SORT_COLUMNS] ?? specificationTemplates.createdAt;
  const orderBy = args.order === "asc" ? asc(sortColumn) : desc(sortColumn);

  // LEFT JOIN + GROUP BY on the template PK: counts fields per template in a
  // single query. (A correlated subquery via `sql` did not correlate reliably.)
  const rows = await db
    .select({
      template: specificationTemplates,
      totalFields: sql<number>`count(${specificationTemplateFields.id})::int`,
    })
    .from(specificationTemplates)
    .leftJoin(
      specificationTemplateFields,
      eq(specificationTemplateFields.templateId, specificationTemplates.id),
    )
    .where(where)
    .groupBy(specificationTemplates.id)
    .orderBy(orderBy)
    .limit(args.limit)
    .offset((args.page - 1) * args.limit);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(specificationTemplates)
    .where(where);

  return {
    rows: rows.map((r) => ({ ...r.template, totalFields: r.totalFields })),
    total: countRow?.count ?? 0,
  };
}

export async function findTemplateById(id: string): Promise<TemplateWithFields | undefined> {
  return db.query.specificationTemplates.findFirst({
    where: and(eq(specificationTemplates.id, id), isNull(specificationTemplates.deletedAt)),
    with: {
      fields: {
        orderBy: (fields, { asc: ascFn }) => [ascFn(fields.sortOrder), ascFn(fields.createdAt)],
      },
    },
  });
}

/** Finds a non-deleted template with a matching name (case-insensitive), optionally excluding one id. */
export async function findTemplateByName(
  name: string,
  excludeId?: string,
): Promise<SpecificationTemplate | undefined> {
  const conditions: SQL[] = [
    isNull(specificationTemplates.deletedAt),
    sql`lower(${specificationTemplates.name}) = lower(${name})`,
  ];
  if (excludeId) {
    conditions.push(ne(specificationTemplates.id, excludeId));
  }
  return db.query.specificationTemplates.findFirst({ where: and(...conditions) });
}

export async function createTemplate(
  template: NewSpecificationTemplate,
  fields: Omit<NewSpecificationTemplateField, "templateId">[],
): Promise<TemplateWithFields> {
  return db.transaction(async (tx) => {
    const [created] = await tx.insert(specificationTemplates).values(template).returning();
    const row = created as SpecificationTemplate;

    let insertedFields: SpecificationTemplateField[] = [];
    if (fields.length > 0) {
      insertedFields = await tx
        .insert(specificationTemplateFields)
        .values(fields.map((f) => ({ ...f, templateId: row.id })))
        .returning();
    }

    return { ...row, fields: insertedFields };
  });
}

export async function updateTemplate(
  id: string,
  changes: Partial<NewSpecificationTemplate>,
  fields?: Omit<NewSpecificationTemplateField, "templateId">[],
): Promise<TemplateWithFields | undefined> {
  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(specificationTemplates)
      .set({ ...changes, updatedAt: new Date() })
      .where(eq(specificationTemplates.id, id))
      .returning();

    if (!updated) return undefined;
    const row = updated as SpecificationTemplate;

    // When fields are provided, replace the whole set (delete + reinsert).
    if (fields !== undefined) {
      await tx
        .delete(specificationTemplateFields)
        .where(eq(specificationTemplateFields.templateId, id));
    }

    const currentFields =
      fields === undefined
        ? await tx.query.specificationTemplateFields.findMany({
            where: eq(specificationTemplateFields.templateId, id),
            orderBy: (f, { asc: ascFn }) => [ascFn(f.sortOrder), ascFn(f.createdAt)],
          })
        : fields.length > 0
          ? await tx
              .insert(specificationTemplateFields)
              .values(fields.map((f) => ({ ...f, templateId: id })))
              .returning()
          : [];

    return { ...row, fields: currentFields };
  });
}

export async function getMaxSortOrder(templateId: string): Promise<number> {
  const [row] = await db
    .select({
      max: sql<number>`coalesce(max(${specificationTemplateFields.sortOrder}), -1)::int`,
    })
    .from(specificationTemplateFields)
    .where(eq(specificationTemplateFields.templateId, templateId));
  return row?.max ?? -1;
}

export async function bulkInsertFields(
  templateId: string,
  fields: Omit<NewSpecificationTemplateField, "templateId">[],
): Promise<SpecificationTemplateField[]> {
  if (fields.length === 0) return [];
  return db.transaction(async (tx) =>
    tx
      .insert(specificationTemplateFields)
      .values(fields.map((f) => ({ ...f, templateId })))
      .returning(),
  );
}

export async function softDeleteTemplate(id: string): Promise<void> {
  const now = new Date();
  await db
    .update(specificationTemplates)
    .set({ deletedAt: now, updatedAt: now })
    .where(eq(specificationTemplates.id, id));
}
