import { orgId } from "./organizations";
import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";

export const themeSettings = pgTable("theme_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: orgId(),
  themeMode: text("theme_mode").notNull().default("light"),
  colorTheme: text("color_theme").notNull().default("ocean-blue"),
  fontFamily: text("font_family").notNull().default("poppins"),
  fontSize: text("font_size").notNull().default("medium"),
  sidebarDefault: text("sidebar_default").notNull().default("expanded"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type ThemeSettings = typeof themeSettings.$inferSelect;
export type NewThemeSettings = typeof themeSettings.$inferInsert;
