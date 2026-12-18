import { orgId } from "./organizations";
import { pgTable, uuid, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";

export const emailSettings = pgTable("email_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: orgId(),
  provider: text("provider").notNull().default("smtp"),
  fromName: text("from_name"),
  fromEmail: text("from_email"),
  smtpHost: text("smtp_host"),
  smtpPort: integer("smtp_port"),
  smtpSecure: boolean("smtp_secure").notNull().default(false),
  smtpUsername: text("smtp_username"),
  smtpPasswordEncrypted: text("smtp_password_encrypted"),
  smtpIgnoreTls: boolean("smtp_ignore_tls").notNull().default(false),
  smtpRequireTls: boolean("smtp_require_tls").notNull().default(false),
  gmailEmail: text("gmail_email"),
  gmailAppPasswordEncrypted: text("gmail_app_password_encrypted"),
  replyTo: text("reply_to"),
  connectionTimeout: integer("connection_timeout"),
  socketTimeout: integer("socket_timeout"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type EmailSettings = typeof emailSettings.$inferSelect;
export type NewEmailSettings = typeof emailSettings.$inferInsert;
