import { orgId } from "./organizations";
import { pgTable, uuid, text, integer, timestamp, type AnyPgColumn } from "drizzle-orm/pg-core";
import { products } from "./products";

export const PRODUCT_ATTACHMENT_TYPES = [
  "artwork",
  "drawing",
  "certificate",
  "product_image",
  "datasheet",
  "other",
] as const;

export type ProductAttachmentType = (typeof PRODUCT_ATTACHMENT_TYPES)[number];

export const productAttachments = pgTable("product_attachments", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: orgId(),
  productId: uuid("product_id")
    .notNull()
    .references((): AnyPgColumn => products.id, { onDelete: "cascade" }),
  type: text("type").notNull().default("other"),
  url: text("url").notNull(),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size").notNull().default(0),
  mimeType: text("mime_type").notNull().default("application/octet-stream"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type ProductAttachment = typeof productAttachments.$inferSelect;
export type NewProductAttachment = typeof productAttachments.$inferInsert;
