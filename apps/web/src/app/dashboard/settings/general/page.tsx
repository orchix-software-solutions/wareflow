"use client";

import { Can } from "@/components/common/can";
import { useCan } from "@/hooks/use-can";
import { useState, useMemo, useEffect } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { OptionToggle } from "@/components/ui/option-toggle";
import { Button } from "@/components/ui/button";
import { useGeneralSettings, useUpdateGeneralSettings } from "@/hooks/general";
import { toast } from "@/lib/toast";
import { FullPageSpinner } from "@/components/common/full-page-spinner";

function buildTimezoneOptions() {
  const now = Date.now();
  const zones: string[] = Intl.supportedValuesOf("timeZone");

  return zones
    .map((tz) => {
      try {
        const parts = new Intl.DateTimeFormat("en", {
          timeZone: tz,
          timeZoneName: "shortOffset",
        }).formatToParts(now);
        const offsetStr = parts.find((p) => p.type === "timeZoneName")?.value ?? "UTC";
        // offsetStr is like "GMT+5:30" or "GMT-8" or "GMT"
        const sign = offsetStr.includes("-") ? "-" : "+";
        const raw = offsetStr.replace("GMT", "").replace("+", "").replace("-", "");
        const [hStr = "0", mStr = "0"] = raw.split(":");
        const h = parseInt(hStr, 10) || 0;
        const m = parseInt(mStr, 10) || 0;
        const totalMins = (sign === "-" ? -1 : 1) * (h * 60 + m);
        const pad = (n: number) => String(n).padStart(2, "0");
        const label = `(UTC${sign}${pad(h)}:${pad(m)}) ${tz.replace(/_/g, " ")}`;
        return { label, value: tz, sortKey: totalMins };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => a!.sortKey - b!.sortKey || a!.label.localeCompare(b!.label))
    .map((tz) => ({ label: tz!.label, value: tz!.value }));
}

function buildCurrencyOptions() {
  const codes: string[] = Intl.supportedValuesOf("currency");
  const names = new Intl.DisplayNames(["en"], { type: "currency" });

  return codes
    .map((code) => {
      try {
        const name = names.of(code) ?? code;
        return { label: `${name} (${code})`, value: code };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => a!.label.localeCompare(b!.label)) as { label: string; value: string }[];
}

const DATE_FORMAT_OPTIONS = [
  { label: "MM/DD/YYYY (e.g. 07/09/2026)", value: "MM/DD/YYYY" },
  { label: "DD/MM/YYYY (e.g. 09/07/2026)", value: "DD/MM/YYYY" },
  { label: "YYYY-MM-DD (e.g. 2026-07-09)", value: "YYYY-MM-DD" },
  { label: "DD-MM-YYYY (e.g. 09-07-2026)", value: "DD-MM-YYYY" },
  { label: "DD MMM YYYY (e.g. 09 Jul 2026)", value: "DD MMM YYYY" },
  { label: "MMM DD, YYYY (e.g. Jul 09, 2026)", value: "MMM DD, YYYY" },
];

const DECIMAL_OPTIONS = [
  { label: "0 — 1,234", value: "0" },
  { label: "1 — 1,234.5", value: "1" },
  { label: "2 — 1,234.56", value: "2" },
  { label: "3 — 1,234.567", value: "3" },
  { label: "4 — 1,234.5678", value: "4" },
];

const WEEKDAY_OPTIONS = [
  { label: "Sunday", value: "sunday" },
  { label: "Monday", value: "monday" },
  { label: "Saturday", value: "saturday" },
];

const TIME_FORMAT_OPTIONS = [
  { label: "12 Hour", value: "12" },
  { label: "24 Hour", value: "24" },
];

const CURRENCY_POSITION_OPTIONS = [
  { label: "Before", value: "before" },
  { label: "After", value: "after" },
];

const SYSTEM_INFO = [
  { label: "Application Version", value: "1.0.0" },
  { label: "Environment", value: "Production" },
  { label: "Database Status", value: "connected", type: "status" as const },
  { label: "Storage Provider", value: "Supabase Storage" },
  { label: "Build Version", value: "build-20260709-001" },
  { label: "Last Updated", value: "09 Jul 2026, 08:42 UTC" },
];

interface FormValues {
  appName: string;
  timezone: string;
  dateFormat: string;
  timeFormat: string;
  currency: string;
  currencySymbol: string;
  currencyPosition: string;
  decimalPlaces: string;
  firstDayOfWeek: string;
  metaTitleTemplate: string;
  defaultMetaDescription: string;
}

const DEFAULT_VALUES: FormValues = {
  appName: "WareFlow",
  timezone: "UTC",
  dateFormat: "DD/MM/YYYY",
  timeFormat: "24",
  currency: "USD",
  currencySymbol: "$",
  currencyPosition: "before",
  decimalPlaces: "2",
  firstDayOfWeek: "sunday",
  metaTitleTemplate: "%PAGE_TITLE% | WareFlow",
  defaultMetaDescription:
    "WareFlow is an enterprise warehouse and inventory platform for managing products, purchases, sales, and reports.",
};

function SystemInfoRow({ label, value, type }: { label: string; value: string; type?: "status" }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400">
        {label}
      </span>
      {type === "status" ? (
        <span className="flex items-center gap-1.5 text-[14px] font-medium text-slate-700">
          {value === "connected" ? (
            <>
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              Connected
            </>
          ) : (
            <>
              <XCircle className="h-4 w-4 shrink-0 text-red-500" />
              Disconnected
            </>
          )}
        </span>
      ) : (
        <span className="text-[14px] font-medium text-slate-700">{value}</span>
      )}
    </div>
  );
}

export default function GeneralSettingsPage() {
  const { can } = useCan();
  usePageHeader("General Settings", "Configure application-wide defaults and localization.");
  useSeo(
    "General Settings",
    "Configure application-wide defaults including timezone, date format, currency, SEO metadata, and localization preferences.",
  );

  const [values, setValues] = useState<FormValues>(DEFAULT_VALUES);

  const { data: settings, isLoading } = useGeneralSettings();
  const { mutate, isPending } = useUpdateGeneralSettings();

  const timezoneOptions = useMemo(() => buildTimezoneOptions(), []);
  const currencyOptions = useMemo(() => buildCurrencyOptions(), []);

  useEffect(() => {
    if (!settings) return;
    setValues({
      appName: settings.applicationName,
      timezone: settings.timezone,
      dateFormat: settings.dateFormat,
      timeFormat: settings.timeFormat,
      currency: settings.currency,
      currencySymbol: settings.currencySymbol,
      currencyPosition: settings.currencyPosition,
      decimalPlaces: settings.decimalPlaces,
      firstDayOfWeek: settings.firstDayOfWeek,
      metaTitleTemplate: settings.metaTitleTemplate,
      defaultMetaDescription: settings.defaultMetaDescription,
    });
  }, [settings]);

  const systemInfo = settings
    ? [
        { label: "Application Version", value: settings.applicationVersion },
        { label: "Environment", value: settings.environment },
        { label: "Database Status", value: settings.databaseStatus, type: "status" as const },
        { label: "Storage Provider", value: settings.storageProvider },
        { label: "Build Version", value: settings.buildVersion },
        { label: "Last Updated", value: settings.lastUpdated ?? "—" },
      ]
    : SYSTEM_INFO;

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function handleCancel() {
    if (settings) {
      setValues({
        appName: settings.applicationName,
        timezone: settings.timezone,
        dateFormat: settings.dateFormat,
        timeFormat: settings.timeFormat,
        currency: settings.currency,
        currencySymbol: settings.currencySymbol,
        currencyPosition: settings.currencyPosition,
        decimalPlaces: settings.decimalPlaces,
        firstDayOfWeek: settings.firstDayOfWeek,
        metaTitleTemplate: settings.metaTitleTemplate,
        defaultMetaDescription: settings.defaultMetaDescription,
      });
    } else {
      setValues(DEFAULT_VALUES);
    }
  }

  function handleSave() {
    mutate(
      {
        applicationName: values.appName,
        timezone: values.timezone,
        dateFormat: values.dateFormat,
        timeFormat: values.timeFormat,
        currency: values.currency,
        currencySymbol: values.currencySymbol,
        currencyPosition: values.currencyPosition,
        decimalPlaces: values.decimalPlaces,
        firstDayOfWeek: values.firstDayOfWeek,
        metaTitleTemplate: values.metaTitleTemplate,
        defaultMetaDescription: values.defaultMetaDescription,
      },
      {
        onSuccess: () => {
          toast.success({ title: "Saved", description: "General settings updated successfully." });
        },
        onError: (err) => {
          toast.error({ title: "Save failed", description: err.message ?? "Something went wrong" });
        },
      },
    );
  }

  if (isLoading && !settings) return <FullPageSpinner />;

  return (
    <fieldset
      disabled={!can("settings.edit")}
      className="min-w-0 border-0 p-0 mx-auto flex w-full max-w-2xl flex-col gap-5"
    >
      {/* Application */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Application</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Basic identity information for this application.
        </p>
        <div className="mt-5">
          <Input
            label="Application Name"
            value={values.appName}
            onChange={(e) => set("appName", e.target.value)}
            placeholder="WareFlow"
          />
        </div>
      </Card>

      {/* Localization */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Localization</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Set regional defaults for language, time, and currency formatting.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <SearchableSelect
              label="Timezone"
              options={timezoneOptions}
              value={values.timezone}
              onValueChange={(v) => set("timezone", v)}
              searchPlaceholder="Search timezones..."
            />
          </div>

          <SearchableSelect
            label="Date Format"
            options={DATE_FORMAT_OPTIONS}
            value={values.dateFormat}
            onValueChange={(v) => set("dateFormat", v)}
            searchPlaceholder="Search formats..."
          />

          <OptionToggle
            label="Time Format"
            options={TIME_FORMAT_OPTIONS}
            value={values.timeFormat}
            onChange={(v) => set("timeFormat", v)}
            fullWidth
          />

          <SearchableSelect
            label="Currency"
            options={currencyOptions}
            value={values.currency}
            onValueChange={(v) => set("currency", v)}
            searchPlaceholder="Search currencies..."
          />

          <Input
            label="Currency Symbol"
            value={values.currencySymbol}
            onChange={(e) => set("currencySymbol", e.target.value)}
            placeholder="$"
          />

          <OptionToggle
            label="Currency Position"
            options={CURRENCY_POSITION_OPTIONS}
            value={values.currencyPosition}
            onChange={(v) => set("currencyPosition", v)}
            fullWidth
          />

          <SearchableSelect
            label="Decimal Places"
            options={DECIMAL_OPTIONS}
            value={values.decimalPlaces}
            onValueChange={(v) => set("decimalPlaces", v)}
            searchPlaceholder="Search..."
          />

          <div className="sm:col-span-2">
            <SearchableSelect
              label="First Day of Week"
              options={WEEKDAY_OPTIONS}
              value={values.firstDayOfWeek}
              onValueChange={(v) => set("firstDayOfWeek", v)}
              searchPlaceholder="Search..."
              className="sm:max-w-[calc(50%-8px)]"
            />
          </div>
        </div>
      </Card>

      {/* SEO */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">SEO</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Control how page titles and descriptions appear in browser tabs and search results.
        </p>

        <div className="mt-5 flex flex-col gap-4">
          <Input
            label="Meta Title Template"
            value={values.metaTitleTemplate}
            onChange={(e) => set("metaTitleTemplate", e.target.value)}
            placeholder="%PAGE_TITLE% | WareFlow"
            hint="Use %PAGE_TITLE% where the current page title should appear — e.g. “Categories | WareFlow”."
          />

          <Textarea
            label="Default Meta Description"
            value={values.defaultMetaDescription}
            onChange={(e) => set("defaultMetaDescription", e.target.value)}
            placeholder="Describe your application for search engines and social previews."
            rows={3}
            hint="Used for pages that don't define their own description."
          />
        </div>
      </Card>

      {/* System Information */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">System</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Read-only information about the running application instance.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 rounded-lg border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2">
          {systemInfo.map((item) => (
            <SystemInfoRow
              key={item.label}
              label={item.label}
              value={item.value}
              type={item.type}
            />
          ))}
        </div>
      </Card>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3">
        <Can permission="settings.edit">
          <Button variant="outline" type="button" onClick={handleCancel} disabled={isPending}>
            Cancel
          </Button>
        </Can>
        <Can permission="settings.edit">
          <Button type="button" onClick={handleSave} isLoading={isPending} disabled={isPending}>
            Save Changes
          </Button>
        </Can>
      </div>
    </fieldset>
  );
}
