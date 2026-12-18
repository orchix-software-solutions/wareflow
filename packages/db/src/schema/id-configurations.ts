import { orgId } from "./organizations";
import { pgTable, uuid, text, boolean, integer, timestamp, unique } from "drizzle-orm/pg-core";

export const idConfigurations = pgTable(
  "id_configurations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    module: text("module").notNull(),
    isEnabled: boolean("is_enabled").notNull().default(false),
    prefix: text("prefix").notNull().default(""),
    separator: text("separator").notNull().default("-"),
    format: text("format").notNull().default("prefix_counter"),
    counterDigits: integer("counter_digits").notNull().default(6),
    startingCounter: integer("starting_counter").notNull().default(1),
    currentCounter: integer("current_counter").notNull().default(1),
    dateFormat: text("date_format"),
    randomLength: integer("random_length"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    moduleUnique: unique("id_configurations_org_module_unique").on(
      table.organizationId,
      table.module,
    ),
  }),
);

export type IdConfiguration = typeof idConfigurations.$inferSelect;
export type NewIdConfiguration = typeof idConfigurations.$inferInsert;
