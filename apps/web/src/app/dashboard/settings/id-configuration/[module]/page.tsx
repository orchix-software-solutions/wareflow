"use client";

import { Can } from "@/components/common/can";
import { useCan } from "@/hooks/use-can";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { OptionToggle } from "@/components/ui/option-toggle";
import { Button } from "@/components/ui/button";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { useIdConfiguration, useUpdateIdConfiguration } from "@/hooks/id-configurations";
import { buildPreviewId } from "@/lib/id-preview";
import { toast } from "@/lib/toast";
import type {
  IdFormat,
  IdDateFormat,
  Separator,
  IdModuleName,
  UpdateIdConfigurationPayload,
} from "@/types/id-configuration";

const MODULE_LABELS: Record<IdModuleName, string> = {
  units: "Units",
  unit_categories: "Unit Categories",
  product_types: "Product Types",
  products: "Products",
  suppliers: "Suppliers",
  purchase_orders: "Purchase Orders",
  raw_materials: "Raw Materials",
  semi_finished_goods: "Semi-Finished Goods",
  finished_goods: "Finished Goods",
  consumables: "Consumables",
};

const FORMAT_OPTIONS: { label: string; value: IdFormat }[] = [
  { label: "Counter only — 000001", value: "counter_only" },
  { label: "Prefix + Counter — CAT-000001", value: "prefix_counter" },
  { label: "Prefix + Date + Counter — CAT-20260713-000001", value: "prefix_date_counter" },
  { label: "Prefix + Random — CAT-A3F7K2", value: "prefix_random" },
  { label: "Prefix + Date + Random — CAT-20260713-A3F7K2", value: "prefix_date_random" },
];

const DATE_FORMAT_OPTIONS: { label: string; value: IdDateFormat }[] = [
  { label: "YYYY (e.g. 2026)", value: "YYYY" },
  { label: "YYYYMM (e.g. 202607)", value: "YYYYMM" },
  { label: "YYYYMMDD (e.g. 20260713)", value: "YYYYMMDD" },
  { label: "DDMMYYYY (e.g. 13072026)", value: "DDMMYYYY" },
];

const COUNTER_DIGITS_OPTIONS = Array.from({ length: 10 }, (_, i) => ({
  label: `${i + 1} digit${i > 0 ? "s" : ""} — ${"0".repeat(i)}1`,
  value: String(i + 1),
}));

const SEPARATOR_OPTIONS: { label: string; value: Separator }[] = [
  { label: "None", value: "none" },
  { label: "-", value: "-" },
  { label: "_", value: "_" },
  { label: "/", value: "/" },
];

interface FormValues {
  isEnabled: boolean;
  prefix: string;
  separator: Separator;
  format: IdFormat;
  counterDigits: number;
  startingCounter: number;
  dateFormat: IdDateFormat | null;
  randomLength: number | null;
}

const DEFAULT_VALUES: FormValues = {
  isEnabled: true,
  prefix: "",
  separator: "-",
  format: "prefix_counter",
  counterDigits: 6,
  startingCounter: 1,
  dateFormat: "YYYYMMDD",
  randomLength: 6,
};

function hasDate(format: IdFormat) {
  return format === "prefix_date_counter" || format === "prefix_date_random";
}
function hasCounter(format: IdFormat) {
  return (
    format === "counter_only" || format === "prefix_counter" || format === "prefix_date_counter"
  );
}
function hasRandom(format: IdFormat) {
  return format === "prefix_random" || format === "prefix_date_random";
}

export default function IdConfigurationModulePage() {
  const { can } = useCan();
  const { module } = useParams<{ module: string }>();
  const router = useRouter();

  const moduleLabel = MODULE_LABELS[module as IdModuleName] ?? module;

  usePageHeader(
    `${moduleLabel} ID Configuration`,
    `Configure how IDs are generated for ${moduleLabel.toLowerCase()}.`,
  );
  useSeo(
    `${moduleLabel} ID Configuration`,
    `Configure auto-generated ID format for ${moduleLabel.toLowerCase()}.`,
  );

  const { data: config, isLoading } = useIdConfiguration(module);
  const { mutate, isPending } = useUpdateIdConfiguration(module);

  const [values, setValues] = useState<FormValues>(DEFAULT_VALUES);

  useEffect(() => {
    if (!config) return;
    setValues({
      isEnabled: config.isEnabled,
      prefix: config.prefix,
      separator: config.separator,
      format: config.format,
      counterDigits: config.counterDigits,
      startingCounter: config.startingCounter,
      dateFormat: config.dateFormat,
      randomLength: config.randomLength,
    });
  }, [config]);

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  const preview = buildPreviewId(values);

  function handleSave() {
    const payload: UpdateIdConfigurationPayload = {
      isEnabled: values.isEnabled,
      prefix: values.prefix,
      separator: values.separator,
      format: values.format,
      counterDigits: values.counterDigits,
      startingCounter: values.startingCounter,
      dateFormat: hasDate(values.format) ? values.dateFormat : null,
      randomLength: hasRandom(values.format) ? values.randomLength : null,
    };

    mutate(payload, {
      onSuccess: () => {
        toast.success({ title: "Saved", description: `${moduleLabel} ID configuration updated.` });
      },
      onError: (err: Error) => {
        toast.error({ title: "Save failed", description: err.message ?? "Something went wrong" });
      },
    });
  }

  if (isLoading && !config) return <FullPageSpinner />;

  return (
    <fieldset
      disabled={!can("settings.edit")}
      className="min-w-0 border-0 p-0 grid grid-cols-1 gap-5 lg:grid-cols-3"
    >
      {/* Form */}
      <div className="lg:col-span-2">
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-slate-900">ID Format</h2>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Control how system-generated IDs look for {moduleLabel.toLowerCase()}.
          </p>

          <div className="mt-5 flex flex-col gap-5">
            {/* Enable / disable */}
            <Switch
              checked={values.isEnabled}
              onChange={(v) => set("isEnabled", v)}
              label="Enable auto-generated IDs"
              hint="When disabled, IDs must be entered manually."
            />

            <hr className="border-slate-100" />

            {/* Prefix */}
            <Input
              label="Prefix"
              value={values.prefix}
              onChange={(e) => set("prefix", e.target.value)}
              placeholder="e.g. CAT, PRD, SUPP"
              disabled={!values.isEnabled}
              hint="Short uppercase code prepended to every ID."
            />

            {/* Format */}
            <SearchableSelect
              label="ID Format"
              options={FORMAT_OPTIONS}
              value={values.format}
              onValueChange={(v) => set("format", v as IdFormat)}
              searchPlaceholder="Search formats..."
              disabled={!values.isEnabled}
            />

            {/* Separator */}
            <OptionToggle
              label="Separator"
              options={SEPARATOR_OPTIONS}
              value={values.separator}
              onChange={(v) => set("separator", v as Separator)}
              fullWidth
              disabled={!values.isEnabled}
            />

            {/* Date format — conditional */}
            {hasDate(values.format) && (
              <SearchableSelect
                label="Date Format"
                options={DATE_FORMAT_OPTIONS}
                value={values.dateFormat ?? "YYYYMMDD"}
                onValueChange={(v) => set("dateFormat", v as IdDateFormat)}
                searchPlaceholder="Search date formats..."
                disabled={!values.isEnabled}
              />
            )}

            {/* Counter fields — conditional */}
            {hasCounter(values.format) && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SearchableSelect
                  label="Counter Digits"
                  options={COUNTER_DIGITS_OPTIONS}
                  value={String(values.counterDigits)}
                  onValueChange={(v) => set("counterDigits", Number(v))}
                  searchPlaceholder="Search..."
                  disabled={!values.isEnabled}
                  hint="Zero-padded width of the counter segment."
                />
                <Input
                  label="Starting Counter"
                  type="number"
                  value={String(values.startingCounter)}
                  onChange={(e) => set("startingCounter", Math.max(1, Number(e.target.value)))}
                  placeholder="1"
                  disabled={!values.isEnabled}
                  hint="Counter value for the very first record."
                />
              </div>
            )}

            {/* Random length — conditional */}
            {hasRandom(values.format) && (
              <Input
                label="Random Segment Length"
                type="number"
                value={String(values.randomLength ?? 6)}
                onChange={(e) => set("randomLength", Math.max(1, Number(e.target.value)))}
                placeholder="6"
                disabled={!values.isEnabled}
                hint="Number of random alphanumeric characters."
              />
            )}
          </div>
        </Card>

        <div className="mt-4 flex items-center justify-end gap-3">
          <Can permission="settings.edit">
            <Button variant="outline" onClick={() => router.back()} disabled={isPending}>
              Cancel
            </Button>
          </Can>
          <Can permission="settings.edit">
            <Button onClick={handleSave} isLoading={isPending} disabled={isPending}>
              Save Changes
            </Button>
          </Can>
        </div>
      </div>

      {/* Preview */}
      <div>
        <div className="sticky top-20">
          <Card className="p-6">
            <h3 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-slate-500">
              Preview
            </h3>
            <p className="mt-0.5 text-[12px] text-slate-400">Updates live as you configure</p>
            <div className="mt-6 flex items-center justify-center rounded-lg bg-brand-50 px-4 py-8">
              <span className="break-all text-center text-xl font-bold text-brand-700 sm:text-2xl">
                {preview}
              </span>
            </div>
            <p className="mt-3 text-center text-[12px] text-slate-400">{moduleLabel} ID</p>
          </Card>
        </div>
      </div>
    </fieldset>
  );
}
