import { orgId } from "./organizations";
import { pgTable, uuid, text, integer, timestamp, unique } from "drizzle-orm/pg-core";

export const applicationAssets = pgTable(
  "application_assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    key: text("key").notNull(), // e.g. "logo-light", "logo-dark", "favicon"
    objectKey: text("object_key").notNull(),
    bucket: text("bucket").notNull(),
    mimeType: text("mime_type").notNull(),
    fileSize: integer("file_size").notNull(),
    url: text("url").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    keyUnique: unique("application_assets_org_key_unique").on(table.organizationId, table.key),
  }),
);

export type ApplicationAsset = typeof applicationAssets.$inferSelect;
export type NewApplicationAsset = typeof applicationAssets.$inferInsert;
