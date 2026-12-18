// ─── Font family ─────────────────────────────────────────────────────────────

export const FONT_STACK_MAP: Record<string, string> = {
  inter: "'Inter', system-ui, sans-serif",
  poppins: "var(--font-poppins), system-ui, sans-serif",
  roboto: "'Roboto', sans-serif",
  "ibm-plex": "'IBM Plex Sans', sans-serif",
};

const GOOGLE_FONTS_ID = "wareflow-google-fonts";
const GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&family=Roboto:wght@400;500;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap";

export function ensureGoogleFontsLoaded(): void {
  if (document.getElementById(GOOGLE_FONTS_ID)) return;
  const link = document.createElement("link");
  link.id = GOOGLE_FONTS_ID;
  link.rel = "stylesheet";
  link.href = GOOGLE_FONTS_URL;
  document.head.appendChild(link);
}

export function applyFontFamily(fontFamily: string): void {
  ensureGoogleFontsLoaded();
  const stack = FONT_STACK_MAP[fontFamily] ?? FONT_STACK_MAP["poppins"]!;
  // Inline style overrides the Tailwind `font-sans` class so switching is instant.
  document.body.style.fontFamily = stack;
}

// ─── Font size ────────────────────────────────────────────────────────────────

const FONT_SIZE_MAP: Record<string, string> = {
  small: "12px",
  medium: "14px",
  large: "16px",
};

export function applyFontSize(fontSize: string): void {
  // Setting font-size on <html> scales all rem-based Tailwind utilities (text-sm,
  // text-base, text-lg, etc.) and element defaults proportionally.
  document.documentElement.style.fontSize = FONT_SIZE_MAP[fontSize] ?? "14px";
}

// ─── Color palette ────────────────────────────────────────────────────────────

interface BrandPalette {
  50: string;
  100: string;
  200: string;
  300: string;
  400: string;
  500: string;
  600: string;
  700: string;
  800: string;
  900: string;
  950: string;
}

interface SidebarPalette {
  bg: string;
  hover: string;
  active: string;
  border: string;
  accent: string;
  accentDark: string;
}

interface ThemePalette {
  brand: BrandPalette;
  sidebar: SidebarPalette;
  ringColor: string;
}

export const THEME_PALETTES: Record<string, ThemePalette> = {
  "ocean-blue": {
    brand: {
      50: "#EEF3FB",
      100: "#D9E5F5",
      200: "#ACCCE8",
      300: "#78AEDB",
      400: "#4588CB",
      500: "#2568B8",
      600: "#1A4A8F",
      700: "#112E66",
      800: "#0A1E46",
      900: "#081632",
      950: "#040D1F",
    },
    sidebar: {
      bg: "#081632",
      hover: "#0D1E42",
      active: "#1A2F55",
      border: "#1A2B4A",
      accent: "#1A4A8F",
      accentDark: "#112E66",
    },
    ringColor: "rgba(37, 104, 184, 0.15)",
  },
  "emerald-green": {
    brand: {
      50: "#ECFDF5",
      100: "#D1FAE5",
      200: "#A7F3D0",
      300: "#6EE7B7",
      400: "#34D399",
      500: "#059669",
      600: "#065F46",
      700: "#064E3B",
      800: "#022C22",
      900: "#011C16",
      950: "#010E0B",
    },
    sidebar: {
      bg: "#011C16",
      hover: "#022C22",
      active: "#064E3B",
      border: "#065F46",
      accent: "#059669",
      accentDark: "#065F46",
    },
    ringColor: "rgba(5, 150, 105, 0.15)",
  },
  "royal-purple": {
    brand: {
      50: "#F5F3FF",
      100: "#EDE9FE",
      200: "#DDD6FE",
      300: "#C4B5FD",
      400: "#A78BFA",
      500: "#7C3AED",
      600: "#4C1D95",
      700: "#3B1578",
      800: "#2D0F5E",
      900: "#1E0A40",
      950: "#0F0520",
    },
    sidebar: {
      bg: "#1E0A40",
      hover: "#2D0F5E",
      active: "#3B1578",
      border: "#4C1D95",
      accent: "#7C3AED",
      accentDark: "#4C1D95",
    },
    ringColor: "rgba(124, 58, 237, 0.15)",
  },
  "sunset-orange": {
    brand: {
      50: "#FFF7ED",
      100: "#FFEDD5",
      200: "#FED7AA",
      300: "#FDBA74",
      400: "#FB923C",
      500: "#EA580C",
      600: "#9A3412",
      700: "#7C2D12",
      800: "#5C1D08",
      900: "#3D0E02",
      950: "#200700",
    },
    sidebar: {
      bg: "#3D0E02",
      hover: "#5C1D08",
      active: "#7C2D12",
      border: "#9A3412",
      accent: "#EA580C",
      accentDark: "#9A3412",
    },
    ringColor: "rgba(234, 88, 12, 0.15)",
  },
  "crimson-red": {
    brand: {
      50: "#FEF2F2",
      100: "#FEE2E2",
      200: "#FECACA",
      300: "#FCA5A5",
      400: "#F87171",
      500: "#DC2626",
      600: "#991B1B",
      700: "#7F1D1D",
      800: "#600E0E",
      900: "#4A0808",
      950: "#2D0404",
    },
    sidebar: {
      bg: "#4A0808",
      hover: "#600E0E",
      active: "#7F1D1D",
      border: "#991B1B",
      accent: "#DC2626",
      accentDark: "#991B1B",
    },
    ringColor: "rgba(220, 38, 38, 0.15)",
  },
};

export function applyThemePalette(colorTheme: string): void {
  const palette = THEME_PALETTES[colorTheme] ?? THEME_PALETTES["ocean-blue"]!;
  const root = document.documentElement;
  const { brand, sidebar } = palette;

  root.style.setProperty("--brand-50", brand[50]);
  root.style.setProperty("--brand-100", brand[100]);
  root.style.setProperty("--brand-200", brand[200]);
  root.style.setProperty("--brand-300", brand[300]);
  root.style.setProperty("--brand-400", brand[400]);
  root.style.setProperty("--brand-500", brand[500]);
  root.style.setProperty("--brand-600", brand[600]);
  root.style.setProperty("--brand-700", brand[700]);
  root.style.setProperty("--brand-800", brand[800]);
  root.style.setProperty("--brand-900", brand[900]);
  root.style.setProperty("--brand-950", brand[950]);

  root.style.setProperty("--sidebar-bg", sidebar.bg);
  root.style.setProperty("--sidebar-hover", sidebar.hover);
  root.style.setProperty("--sidebar-active", sidebar.active);
  root.style.setProperty("--sidebar-border", sidebar.border);
  root.style.setProperty("--sidebar-accent", sidebar.accent);
  root.style.setProperty("--sidebar-accent-dark", sidebar.accentDark);
  root.style.setProperty("--brand-ring", palette.ringColor);
}
