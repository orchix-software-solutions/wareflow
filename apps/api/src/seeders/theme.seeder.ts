import { findThemeSettings, upsertThemeSettings } from "@/modules/theme/theme.repository";

interface SeedLogger {
  info: (obj: unknown, msg?: string) => void;
  warn: (obj: unknown, msg?: string) => void;
}

export async function seedThemeSettings(log: SeedLogger): Promise<void> {
  if (await findThemeSettings()) return;
  await upsertThemeSettings({
    themeMode: "light",
    colorTheme: "ocean-blue",
    fontFamily: "poppins",
    fontSize: "medium",
    sidebarDefault: "expanded",
  });
  log.info("Seeded theme_settings with defaults");
}
