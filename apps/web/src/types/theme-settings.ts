export interface ThemeSettings {
  themeMode: "light" | "dark" | "system";
  colorTheme: "ocean-blue" | "emerald-green" | "royal-purple" | "sunset-orange" | "crimson-red";
  fontFamily: "inter" | "poppins" | "roboto" | "ibm-plex";
  fontSize: "small" | "medium" | "large";
  sidebarDefault: "expanded" | "collapsed";
}

export interface UpdateThemeSettingsPayload {
  themeMode: string;
  colorTheme: string;
  fontFamily: string;
  fontSize: string;
  sidebarDefault: string;
}
