import { orgId } from "./organizations";
import {
  pgTable,
  uuid,
  text,
  integer,
  numeric,
  timestamp,
  type AnyPgColumn,
  foreignKey,
} from "drizzle-orm/pg-core";
import { boms } from "./boms";
import { products } from "./products";
import { units } from "./units";

export const bomComponents = pgTable(
  "bom_components",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    bomId: uuid("bom_id").notNull(),
    rawMaterialProductId: uuid("raw_material_product_id").notNull(),
    quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull(),
    unitId: uuid("unit_id")
      .notNull()
      .references((): AnyPgColumn => units.id),
    wastePercentage: numeric("waste_percentage", { precision: 5, scale: 2 }),
    notes: text("notes"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    bomIdOrgFk: foreignKey({
      name: "bom_components_bom_id_org_fk",
      columns: [table.organizationId, table.bomId],
      foreignColumns: [boms.organizationId, boms.id],
    }).onDelete("cascade"),
    rawMaterialProductIdOrgFk: foreignKey({
      name: "bom_components_raw_material_product_id_org_fk",
      columns: [table.organizationId, table.rawMaterialProductId],
      foreignColumns: [products.organizationId, products.id],
    }),
  }),
);

export type BomComponent = typeof bomComponents.$inferSelect;
export type NewBomComponent = typeof bomComponents.$inferInsert;
