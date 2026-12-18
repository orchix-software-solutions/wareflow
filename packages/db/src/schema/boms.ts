import { orgId } from "./organizations";
import { pgTable, uuid, text, timestamp, foreignKey, unique } from "drizzle-orm/pg-core";
import { products } from "./products";

export const boms = pgTable(
  "boms",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    bomNumber: text("bom_number"),
    finishedGoodProductId: uuid("finished_good_product_id").notNull(),
    version: text("version").notNull().default("1"),
    description: text("description"),
    status: text("status").notNull().default("active"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    orgIdUnique: unique("boms_org_id_unique").on(table.organizationId, table.id),
    finishedGoodProductIdOrgFk: foreignKey({
      name: "boms_finished_good_product_id_org_fk",
      columns: [table.organizationId, table.finishedGoodProductId],
      foreignColumns: [products.organizationId, products.id],
    }),
  }),
);

export type Bom = typeof boms.$inferSelect;
export type NewBom = typeof boms.$inferInsert;
