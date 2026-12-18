export interface ThemeSettingsResponse {
  themeMode: string;
  colorTheme: string;
  fontFamily: string;
  fontSize: string;
  sidebarDefault: string;
}

export interface UpdateThemeSettingsInput {
  themeMode: string;
  colorTheme: string;
  fontFamily: string;
  fontSize: string;
  sidebarDefault: string;
}
