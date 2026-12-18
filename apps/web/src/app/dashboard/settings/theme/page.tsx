"use client";

import { Can } from "@/components/common/can";
import { useCan } from "@/hooks/use-can";
import { useState, useEffect } from "react";
import { Sun, Moon, Monitor, Check, Loader2 } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useThemeSettings, useUpdateThemeSettings } from "@/hooks/theme";
import { toast } from "@/lib/toast";
import { applyThemePalette, applyFontFamily, applyFontSize } from "@/lib/theme-vars";
import { useSidebarStore } from "@/store/use-sidebar-store";
import { Card } from "@/components/ui/card";
import { OptionToggle } from "@/components/ui/option-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ColorTheme {
  id: string;
  name: string;
  tag?: string;
  primary: string;
  accent: string;
  light: string;
}

interface FontFamily {
  value: string;
  label: string;
  stack: string;
}

interface FontSize {
  value: string;
  label: string;
  base: string;
  heading: string;
}

const COLOR_THEMES: ColorTheme[] = [
  {
    id: "ocean-blue",
    name: "Ocean Blue",
    tag: "Default",
    primary: "#1A4A8F",
    accent: "#2568B8",
    light: "#EEF3FB",
  },
  {
    id: "emerald-green",
    name: "Emerald Green",
    primary: "#065F46",
    accent: "#059669",
    light: "#ECFDF5",
  },
  {
    id: "royal-purple",
    name: "Royal Purple",
    primary: "#4C1D95",
    accent: "#7C3AED",
    light: "#F5F3FF",
  },
  {
    id: "sunset-orange",
    name: "Sunset Orange",
    primary: "#9A3412",
    accent: "#EA580C",
    light: "#FFF7ED",
  },
  {
    id: "crimson-red",
    name: "Crimson Red",
    primary: "#991B1B",
    accent: "#DC2626",
    light: "#FEF2F2",
  },
];

const FONT_FAMILIES: FontFamily[] = [
  { value: "inter", label: "Inter", stack: "'Inter', system-ui, sans-serif" },
  { value: "poppins", label: "Poppins", stack: "'Poppins', sans-serif" },
  { value: "roboto", label: "Roboto", stack: "'Roboto', sans-serif" },
  { value: "ibm-plex", label: "IBM Plex Sans", stack: "'IBM Plex Sans', sans-serif" },
];

const FONT_SIZES: FontSize[] = [
  { value: "small", label: "Small", base: "12px", heading: "15px" },
  { value: "medium", label: "Medium", base: "14px", heading: "18px" },
  { value: "large", label: "Large", base: "16px", heading: "21px" },
];

const THEME_MODE_OPTIONS = [
  { value: "light", label: "Light", icon: <Sun className="h-3.5 w-3.5" /> },
  { value: "dark", label: "Dark", icon: <Moon className="h-3.5 w-3.5" /> },
  { value: "system", label: "System", icon: <Monitor className="h-3.5 w-3.5" /> },
];

const SIDEBAR_OPTIONS = [
  { value: "expanded", label: "Expanded" },
  { value: "collapsed", label: "Collapsed" },
];

interface FormValues {
  themeMode: string;
  colorTheme: string;
  fontFamily: string;
  fontSize: string;
  sidebarDefault: string;
}

const DEFAULT_VALUES: FormValues = {
  themeMode: "light",
  colorTheme: "ocean-blue",
  fontFamily: "poppins",
  fontSize: "medium",
  sidebarDefault: "expanded",
};

const PREVIEW_ROWS = [
  { product: "Wireless Keyboard", sku: "WK-001", stock: "142 units", status: "In Stock", ok: true },
  { product: "USB-C Hub", sku: "UC-204", stock: "7 units", status: "Low Stock", ok: false },
];

export default function ThemeSettingsPage() {
  const { can } = useCan();
  usePageHeader("Theme", "Customize the appearance and color scheme of the app.");
  useSeo(
    "Theme",
    "Customize the appearance of WareFlow — choose a color palette, font, font size, and sidebar default.",
  );

  const { data: serverSettings, isLoading } = useThemeSettings();
  const { mutate: updateSettings, isPending } = useUpdateThemeSettings();

  const [mounted, setMounted] = useState(false);
  const [values, setValues] = useState<FormValues>(DEFAULT_VALUES);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (serverSettings) {
      setValues({
        themeMode: serverSettings.themeMode,
        colorTheme: serverSettings.colorTheme,
        fontFamily: serverSettings.fontFamily,
        fontSize: serverSettings.fontSize,
        sidebarDefault: serverSettings.sidebarDefault,
      });
      setIsDirty(false);
    }
  }, [serverSettings]);

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
    const v = value as string;
    if (key === "colorTheme") applyThemePalette(v);
    if (key === "fontFamily") applyFontFamily(v);
    if (key === "fontSize") applyFontSize(v);
    if (key === "sidebarDefault") useSidebarStore.getState().setCollapsed(v === "collapsed");
  }

  function handleReset() {
    if (serverSettings) {
      setValues({
        themeMode: serverSettings.themeMode,
        colorTheme: serverSettings.colorTheme,
        fontFamily: serverSettings.fontFamily,
        fontSize: serverSettings.fontSize,
        sidebarDefault: serverSettings.sidebarDefault,
      });
      applyThemePalette(serverSettings.colorTheme);
      applyFontFamily(serverSettings.fontFamily);
      applyFontSize(serverSettings.fontSize);
      useSidebarStore.getState().setCollapsed(serverSettings.sidebarDefault === "collapsed");
      setIsDirty(false);
    }
  }

  function handleSave() {
    updateSettings(values, {
      onSuccess: () => {
        toast.success({ title: "Theme saved", description: "Theme settings saved successfully" });
        setIsDirty(false);
      },
      onError: (err) => {
        toast.error({
          title: "Save failed",
          description: err.message ?? "Failed to save theme settings",
        });
      },
    });
  }

  const activeTheme: ColorTheme =
    COLOR_THEMES.find((t) => t.id === values.colorTheme) ?? COLOR_THEMES[0]!;
  const activeFont: FontFamily =
    FONT_FAMILIES.find((f) => f.value === values.fontFamily) ?? FONT_FAMILIES[0]!;
  const activeFontSize: FontSize =
    FONT_SIZES.find((s) => s.value === values.fontSize) ?? FONT_SIZES[1]!;

  if (!mounted || isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <fieldset
      disabled={!can("settings.edit")}
      className="min-w-0 border-0 p-0 mx-auto flex w-full max-w-2xl flex-col gap-5"
    >
      {/* Appearance */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Appearance</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Choose how the application looks on your device.
        </p>
        <div className="mt-5">
          <OptionToggle
            label="Theme Mode"
            options={THEME_MODE_OPTIONS}
            value={values.themeMode}
            onChange={(v) => set("themeMode", v)}
            fullWidth
          />
        </div>
      </Card>

      {/* Color Theme */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Color Theme</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Select a color palette for the application interface.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {COLOR_THEMES.map((theme) => {
            const isSelected = values.colorTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => set("colorTheme", theme.id)}
                style={isSelected ? { borderColor: theme.primary } : undefined}
                className={cn(
                  "relative flex flex-col overflow-hidden rounded-xl border-2 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1",
                  isSelected
                    ? "shadow-md"
                    : "border-slate-200 hover:border-slate-300 hover:shadow-sm",
                )}
              >
                {/* Gradient swatch */}
                <div
                  className="h-14 w-full"
                  style={{
                    background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.accent} 100%)`,
                  }}
                >
                  {/* Mini sidebar + content preview */}
                  <div className="flex h-full gap-1 p-1.5">
                    <div
                      className="w-3 rounded-sm opacity-60"
                      style={{ backgroundColor: theme.primary, filter: "brightness(0.6)" }}
                    />
                    <div className="flex flex-1 flex-col gap-1">
                      <div className="h-1.5 w-3/4 rounded-sm bg-white opacity-30" />
                      <div className="h-1 w-1/2 rounded-sm bg-white opacity-20" />
                      <div className="mt-auto h-3 w-2/3 rounded-sm bg-white opacity-40" />
                    </div>
                  </div>
                </div>
                {/* Accent dot row */}
                <div className="flex items-center gap-1.5 px-2.5 py-1.5">
                  <div className="h-2 w-2 rounded-full" style={{ backgroundColor: theme.accent }} />
                  <div className="h-1.5 flex-1 rounded-full bg-slate-100" />
                </div>
                {/* Name */}
                <div className="px-2.5 pb-2.5">
                  <p className="text-[11px] font-semibold leading-tight text-slate-700">
                    {theme.name}
                  </p>
                  {theme.tag && (
                    <p className="mt-0.5 text-[10px] font-medium text-slate-400">{theme.tag}</p>
                  )}
                </div>
                {/* Selected checkmark */}
                {isSelected && (
                  <div
                    className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full shadow-sm"
                    style={{ backgroundColor: theme.primary }}
                  >
                    <Check className="h-3 w-3 text-white" strokeWidth={3} />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Typography */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Typography</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Set the typeface and reading size across the application.
        </p>
        <div className="mt-5 flex flex-col gap-5">
          {/* Font Family */}
          <div>
            <p className="mb-2 text-[13px] font-medium text-slate-900">Font Family</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {FONT_FAMILIES.map((font) => {
                const isSelected = values.fontFamily === font.value;
                return (
                  <button
                    key={font.value}
                    type="button"
                    onClick={() => set("fontFamily", font.value)}
                    className={cn(
                      "flex flex-col items-start rounded-[10px] border px-3.5 py-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2",
                      isSelected
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
                    )}
                  >
                    <span
                      className="text-[18px] font-semibold leading-none"
                      style={{ fontFamily: font.stack }}
                    >
                      Aa
                    </span>
                    <span className="mt-1.5 text-[11px] font-medium leading-snug opacity-80">
                      {font.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font Size */}
          <OptionToggle
            label="Font Size"
            options={FONT_SIZES.map((s) => ({ value: s.value, label: s.label }))}
            value={values.fontSize}
            onChange={(v) => set("fontSize", v)}
            fullWidth
          />
        </div>
      </Card>

      {/* Navigation */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Navigation</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Configure the default state of the sidebar navigation.
        </p>
        <div className="mt-5">
          <OptionToggle
            label="Sidebar Default"
            options={SIDEBAR_OPTIONS}
            value={values.sidebarDefault}
            onChange={(v) => set("sidebarDefault", v)}
            fullWidth
          />
        </div>
      </Card>

      {/* Live Preview */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">Live Preview</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Updates instantly as you change settings above.
            </p>
          </div>
          <span
            className="rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.06em]"
            style={{ backgroundColor: activeTheme.light, color: activeTheme.primary }}
          >
            {activeTheme.name}
          </span>
        </div>

        <div className="p-6" style={{ fontFamily: activeFont.stack }}>
          {/* Heading */}
          <h3 className="font-semibold text-slate-900" style={{ fontSize: activeFontSize.heading }}>
            Inventory Overview
          </h3>

          {/* Paragraph */}
          <p className="mt-1 text-slate-500" style={{ fontSize: activeFontSize.base }}>
            Track stock levels, movements, and valuations across all warehouses in real time.
          </p>

          {/* Actions + Input row */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              className="rounded-[10px] px-4 py-2 font-semibold uppercase tracking-[0.05em] text-white transition-colors"
              style={{ backgroundColor: activeTheme.primary, fontSize: activeFontSize.base }}
            >
              Add Stock
            </button>
            <button
              type="button"
              className="rounded-[10px] border border-slate-200 bg-white px-4 py-2 font-semibold uppercase tracking-[0.05em] text-slate-700"
              style={{ fontSize: activeFontSize.base }}
            >
              Export
            </button>
            <div
              className="flex h-10 min-w-0 flex-1 items-center rounded-[10px] border border-slate-200 px-3.5"
              style={{ fontSize: activeFontSize.base }}
            >
              <span className="truncate text-slate-400">Search products…</span>
            </div>
          </div>

          {/* Table */}
          <div className="mt-4 overflow-hidden rounded-lg border border-slate-100">
            <div className="grid grid-cols-4 border-b border-slate-100 bg-slate-50 px-4 py-2">
              {["Product", "SKU", "Stock", "Status"].map((col) => (
                <span
                  key={col}
                  className="font-semibold uppercase tracking-[0.06em] text-slate-400"
                  style={{ fontSize: "10px" }}
                >
                  {col}
                </span>
              ))}
            </div>
            {PREVIEW_ROWS.map((row) => (
              <div
                key={row.sku}
                className="grid grid-cols-4 items-center border-b border-slate-50 px-4 py-3 last:border-0"
              >
                <span
                  className="truncate font-medium text-slate-800"
                  style={{ fontSize: activeFontSize.base }}
                >
                  {row.product}
                </span>
                <span className="text-slate-500" style={{ fontSize: activeFontSize.base }}>
                  {row.sku}
                </span>
                <span className="text-slate-700" style={{ fontSize: activeFontSize.base }}>
                  {row.stock}
                </span>
                <span>
                  <span
                    className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: row.ok ? activeTheme.light : "#FEF3C7",
                      color: row.ok ? activeTheme.primary : "#92400E",
                    }}
                  >
                    {row.status}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3">
        <Can permission="settings.edit">
          <Button
            variant="outline"
            type="button"
            onClick={handleReset}
            disabled={!isDirty || isPending}
          >
            Cancel
          </Button>
        </Can>
        <Can permission="settings.edit">
          <Button
            type="button"
            onClick={handleSave}
            disabled={!isDirty || isPending}
            leftIcon={isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : undefined}
          >
            {isPending ? "Saving…" : "Save Changes"}
          </Button>
        </Can>
      </div>
    </fieldset>
  );
}
