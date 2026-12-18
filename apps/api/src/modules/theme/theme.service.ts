import { findThemeSettings, upsertThemeSettings } from "./theme.repository";
import type { ThemeSettingsResponse, UpdateThemeSettingsInput } from "./theme.types";

const DEFAULT_RESPONSE: ThemeSettingsResponse = {
  themeMode: "light",
  colorTheme: "ocean-blue",
  fontFamily: "poppins",
  fontSize: "medium",
  sidebarDefault: "expanded",
};

function toResponse(row: Awaited<ReturnType<typeof findThemeSettings>>): ThemeSettingsResponse {
  if (!row) return DEFAULT_RESPONSE;
  return {
    themeMode: row.themeMode,
    colorTheme: row.colorTheme,
    fontFamily: row.fontFamily,
    fontSize: row.fontSize,
    sidebarDefault: row.sidebarDefault,
  };
}

export async function getThemeSettings(): Promise<ThemeSettingsResponse> {
  const row = await findThemeSettings();
  return toResponse(row);
}

export async function updateThemeSettings(
  input: UpdateThemeSettingsInput,
): Promise<ThemeSettingsResponse> {
  const row = await upsertThemeSettings(input);
  return toResponse(row);
}
