import { db, themeSettings, type ThemeSettings } from "@wareflow/db";

const DEFAULT_THEME: Omit<ThemeSettings, "id" | "organizationId" | "createdAt" | "updatedAt"> = {
  themeMode: "light",
  colorTheme: "ocean-blue",
  fontFamily: "poppins",
  fontSize: "medium",
  sidebarDefault: "expanded",
};

export async function findThemeSettings(): Promise<ThemeSettings | undefined> {
  return db.query.themeSettings.findFirst();
}

export async function upsertThemeSettings(
  data: Partial<typeof DEFAULT_THEME>,
): Promise<ThemeSettings> {
  const existing = await findThemeSettings();

  if (existing) {
    const [updated] = await db
      .update(themeSettings)
      .set({ ...data, updatedAt: new Date() })
      .returning();
    return updated!;
  }

  const [created] = await db
    .insert(themeSettings)
    .values({ ...DEFAULT_THEME, ...data })
    .returning();
  return created!;
}
