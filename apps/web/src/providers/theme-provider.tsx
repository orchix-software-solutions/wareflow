"use client";

import { useEffect, useState } from "react";
import { useThemeSettings } from "@/hooks/theme";
import { applyThemePalette, applyFontFamily, applyFontSize } from "@/lib/theme-vars";
import { FullPageSpinner } from "@/components/common/full-page-spinner";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { data: settings, isError } = useThemeSettings();
  const [themeReady, setThemeReady] = useState(false);

  useEffect(() => {
    if (!settings) return;

    applyThemePalette(settings.colorTheme);
    applyFontFamily(settings.fontFamily);
    applyFontSize(settings.fontSize);

    const effectiveMode =
      settings.themeMode === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : settings.themeMode;

    document.documentElement.classList.toggle("dark", effectiveMode === "dark");

    // Only unmask the app after CSS vars are written — prevents the flash
    // where children paint with the default ocean-blue palette first.
    setThemeReady(true);
  }, [settings]);

  // If the API errors out, unblock so the app is still usable with defaults.
  useEffect(() => {
    if (isError) setThemeReady(true);
  }, [isError]);

  useEffect(() => {
    if (!settings || settings.themeMode !== "system") return;

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => {
      document.documentElement.classList.toggle("dark", e.matches);
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [settings?.themeMode]);

  if (!themeReady) return <FullPageSpinner />;

  return <>{children}</>;
}
