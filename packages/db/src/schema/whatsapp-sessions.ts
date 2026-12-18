import { orgId } from "./organizations";
import { pgTable, uuid, text, timestamp, unique } from "drizzle-orm/pg-core";

export const whatsappSessions = pgTable(
  "whatsapp_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    // Only one Evolution instance is ever created for this app, so a fixed name is fine —
    // the `unique` constraint plus find-or-create in the repository enforces "single row".
    instanceName: text("instance_name").notNull(),
    sessionName: text("session_name").notNull().default("WareFlow WhatsApp"),
    phoneNumber: text("phone_number"),
    connectedName: text("connected_name"),
    profilePictureUrl: text("profile_picture_url"),
    status: text("status").notNull().default("disconnected"),
    lastConnectedAt: timestamp("last_connected_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    instanceNameUnique: unique("whatsapp_sessions_org_instance_name_unique").on(
      table.organizationId,
      table.instanceName,
    ),
  }),
);

export type WhatsAppSession = typeof whatsappSessions.$inferSelect;
export type NewWhatsAppSession = typeof whatsappSessions.$inferInsert;
