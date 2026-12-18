"use client";

import { useEffect, useMemo, useState } from "react";
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { MultiStepDialog } from "@/components/common/multi-step-dialog";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { parseSpreadsheet } from "./parse-spreadsheet";
import { autoMapColumns } from "./auto-map";
import { WizardStepper } from "./wizard-stepper";
import {
  IGNORE_COLUMN,
  type BuiltRow,
  type ColumnMapping,
  type ImportConfig,
  type ImportResult,
  type ParsedSheet,
} from "./types";

const STEP_LABELS = ["Upload File", "Map Columns", "Preview & Validate", "Import Complete"];
const PREVIEW_ROW_CAP = 100;
const ERROR_LIST_CAP = 50;

interface ImportWizardDialogProps<TRow> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  config: ImportConfig<TRow>;
  /** Called after a successful import (e.g. to invalidate queries / refetch). */
  onImported?: (result: ImportResult) => void;
  /** Handler for the success screen's "View Fields" action. */
  onViewEntities?: () => void;
}

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

function MetaItem({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
      <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 truncate text-[14px] font-medium text-slate-900">{value}</dd>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "neutral" | "success" | "danger" | "brand";
}) {
  const toneClass =
    tone === "success"
      ? "text-emerald-600"
      : tone === "danger"
        ? "text-red-600"
        : tone === "brand"
          ? "text-brand-600"
          : "text-slate-900";
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">{label}</p>
      <p className={cn("mt-1 text-2xl font-semibold tabular-nums", toneClass)}>{value}</p>
    </div>
  );
}

export function ImportWizardDialog<TRow>({
  open,
  onOpenChange,
  title,
  description,
  config,
  onImported,
  onViewEntities,
}: ImportWizardDialogProps<TRow>) {
  const [step, setStep] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<ParsedSheet | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [autoMapped, setAutoMapped] = useState<Set<string>>(new Set());
  const [isDragging, setIsDragging] = useState(false);
  const [importOnlyValid, setImportOnlyValid] = useState(true);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);

  function resetState() {
    setStep(0);
    setFile(null);
    setParsing(false);
    setParseError(null);
    setSheet(null);
    setMapping({});
    setAutoMapped(new Set());
    setIsDragging(false);
    setImportOnlyValid(true);
    setImporting(false);
    setResult(null);
    setDurationMs(null);
  }

  // Clear all state once the dialog is fully closed so the next open starts fresh.
  useEffect(() => {
    if (!open) resetState();
  }, [open]);

  async function handleFile(selected: File | null) {
    if (!selected) return;
    setFile(selected);
    setParsing(true);
    setParseError(null);
    setSheet(null);
    try {
      const parsed = await parseSpreadsheet(selected);
      if (parsed.headers.length === 0) {
        throw new Error("No columns were detected in the first row.");
      }
      const { mapping: autoMapping, autoMapped: mapped } = autoMapColumns(
        parsed.headers,
        config.fields,
      );
      setSheet(parsed);
      setMapping(autoMapping);
      setAutoMapped(mapped);
    } catch (error) {
      setParseError(error instanceof Error ? error.message : "Could not read this file.");
      setFile(null);
    } finally {
      setParsing(false);
    }
  }

  const headerOptions = useMemo(
    () => [
      { label: "— Ignore Column —", value: IGNORE_COLUMN },
      ...(sheet?.headers ?? []).map((h) => ({ label: h, value: h })),
    ],
    [sheet],
  );

  const requiredMapped = useMemo(
    () =>
      config.fields
        .filter((f) => f.required)
        .every((f) => mapping[f.key] && mapping[f.key] !== IGNORE_COLUMN),
    [config.fields, mapping],
  );

  const builtRows = useMemo<BuiltRow<TRow>[]>(() => {
    if (!sheet) return [];
    const rows: BuiltRow<TRow>[] = [];
    sheet.rows.forEach((sourceRow, index) => {
      const raw: Record<string, string> = {};
      for (const field of config.fields) {
        const mapped = mapping[field.key];
        raw[field.key] = mapped && mapped !== IGNORE_COLUMN ? (sourceRow[mapped] ?? "") : "";
      }
      const { value, errors, isEmpty } = config.buildRow(raw, { index });
      if (isEmpty) return;
      rows.push({ index, rowNumber: index + 2, value, errors, isValid: errors.length === 0 });
    });
    config.crossValidate?.(rows);
    rows.forEach((r) => {
      r.isValid = r.errors.length === 0;
    });
    return rows;
  }, [sheet, mapping, config]);

  const validRows = useMemo(() => builtRows.filter((r) => r.isValid), [builtRows]);
  const invalidRows = useMemo(() => builtRows.filter((r) => !r.isValid), [builtRows]);
  const rowsToImport = importOnlyValid ? validRows : builtRows;
  const canImport =
    validRows.length > 0 && (importOnlyValid || invalidRows.length === 0) && !importing;

  async function handleImport() {
    const start = performance.now();
    setImporting(true);
    try {
      const res = await config.onImport(rowsToImport.map((r) => r.value));
      setResult(res);
      setDurationMs(performance.now() - start);
      setStep(3);
      onImported?.(res);
    } catch (error) {
      toast.error({
        title: "Import Failed",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    } finally {
      setImporting(false);
    }
  }

  const entityLabel = config.entityLabel ?? "row";
  const entityLabelPlural = `${entityLabel}s`;

  // ---- Footers (per step) ----
  // All buttons are type="button" — the wizard may be mounted inside a <form>
  // (e.g. the create/edit spec-template form), where an untyped button would
  // default to type="submit" and submit that form.
  const footers: (React.ReactNode | null)[] = [
    <>
      <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
        Cancel
      </Button>
      <Button type="button" onClick={() => setStep(1)} disabled={!sheet || parsing}>
        Next
      </Button>
    </>,
    <>
      <Button type="button" variant="outline" onClick={() => setStep(0)}>
        Back
      </Button>
      <Button type="button" onClick={() => setStep(2)} disabled={!requiredMapped}>
        Next
      </Button>
    </>,
    <>
      <Button type="button" variant="outline" onClick={() => setStep(1)} disabled={importing}>
        Back
      </Button>
      <Button type="button" onClick={handleImport} disabled={!canImport} isLoading={importing}>
        Import{validRows.length > 0 ? ` ${rowsToImport.length}` : ""}
      </Button>
    </>,
    <>
      {onViewEntities && (
        <Button type="button" variant="outline" onClick={onViewEntities}>
          View Fields
        </Button>
      )}
      <Button type="button" variant="outline" onClick={resetState}>
        Import Another File
      </Button>
      <Button type="button" onClick={() => onOpenChange(false)}>
        Close
      </Button>
    </>,
  ];

  const steps = STEP_LABELS.map(() => ({ title, description, footer: footers[step] }));

  return (
    <MultiStepDialog
      open={open}
      onOpenChange={onOpenChange}
      steps={steps}
      currentStep={step}
      subSteps={STEP_LABELS.length}
      currentSubStep={step}
      className="md:max-w-[900px] md:h-[86vh] md:max-h-[90vh]"
    >
      <div className="flex flex-col gap-6">
        <WizardStepper steps={STEP_LABELS} current={step} />

        {/* STEP 1 — UPLOAD */}
        {step === 0 && (
          <div className="flex flex-col gap-5">
            <div
              role="button"
              tabIndex={0}
              onClick={() => document.getElementById("import-file-input")?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  document.getElementById("import-file-input")?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleFile(e.dataTransfer.files?.[0] ?? null);
              }}
              className={cn(
                "flex min-h-[200px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center outline-none transition-colors",
                isDragging ? "border-brand-600 bg-brand-50" : "border-slate-200 bg-[#F8FAFC]",
              )}
            >
              <input
                id="import-file-input"
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => void handleFile(e.target.files?.[0] ?? null)}
              />
              <UploadCloud className="h-10 w-10 text-slate-400" />
              <p className="mt-3 text-[15px] font-medium text-slate-900">
                Drag &amp; drop your file here
              </p>
              <p className="mt-0.5 text-[13px] text-slate-500">
                or <span className="text-brand-600 underline-offset-2 hover:underline">browse</span>{" "}
                to choose a file
              </p>
              <p className="mt-2 text-[12px] text-slate-400">Supported formats: XLSX, XLS, CSV</p>
            </div>

            {parsing && <p className="text-[13px] text-slate-500">Reading file…</p>}
            {parseError && <p className="text-[13px] text-red-600">{parseError}</p>}

            {sheet && !parsing && (
              <div>
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 text-brand-600" />
                  <span className="text-[14px] font-medium text-slate-900">Detected File</span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  <MetaItem label="Filename" value={sheet.fileName} />
                  <MetaItem label="File Size" value={file ? formatSize(file.size) : "—"} />
                  <MetaItem label="Rows Detected" value={sheet.rowCount} />
                  <MetaItem label="Columns Detected" value={sheet.columnCount} />
                  <MetaItem label="Worksheet" value={sheet.sheetName} />
                </dl>
              </div>
            )}
          </div>
        )}

        {/* STEP 2 — MAP COLUMNS */}
        {step === 1 && sheet && (
          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-[13px] text-slate-600">
              Match each WareFlow field to a column detected in your file. Required fields are
              marked with <span className="text-red-500">*</span>. We&apos;ve auto-matched what we
              could.
            </div>
            <div className="hidden grid-cols-[1fr_1fr] gap-4 px-1 sm:grid">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                WareFlow Field
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                Detected Column
              </span>
            </div>
            <div className="flex flex-col gap-3">
              {config.fields.map((field) => (
                <div
                  key={field.key}
                  className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_1fr] sm:gap-4"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-medium text-slate-900">
                      {field.label}
                      {field.required && <span className="ml-0.5 text-red-500">*</span>}
                    </span>
                    {autoMapped.has(field.key) && mapping[field.key] !== IGNORE_COLUMN && (
                      <Badge variant="success">Auto Mapped</Badge>
                    )}
                  </div>
                  <Select
                    options={headerOptions}
                    value={mapping[field.key] ?? IGNORE_COLUMN}
                    onValueChange={(value) => {
                      setMapping((prev) => ({ ...prev, [field.key]: value }));
                      setAutoMapped((prev) => {
                        const next = new Set(prev);
                        next.delete(field.key);
                        return next;
                      });
                    }}
                  />
                </div>
              ))}
            </div>
            {!requiredMapped && (
              <p className="text-[13px] text-red-600">Map all required fields to continue.</p>
            )}
          </div>
        )}

        {/* STEP 3 — PREVIEW & VALIDATE */}
        {step === 2 && sheet && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <SummaryCard label="Rows Found" value={builtRows.length} tone="neutral" />
              <SummaryCard label="Valid Rows" value={validRows.length} tone="success" />
              <SummaryCard label="Invalid Rows" value={invalidRows.length} tone="danger" />
              <SummaryCard
                label={`${entityLabelPlural} To Import`}
                value={rowsToImport.length}
                tone="brand"
              />
            </div>

            {invalidRows.length > 0 && (
              <div className="rounded-lg border border-red-200 bg-red-50/60 p-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  <span className="text-[13px] font-semibold text-red-700">
                    {invalidRows.length} row{invalidRows.length === 1 ? "" : "s"} need attention
                  </span>
                </div>
                <ul className="mt-2 flex flex-col gap-1">
                  {invalidRows.slice(0, ERROR_LIST_CAP).map((row) => (
                    <li key={row.index} className="text-[13px] text-red-700">
                      <span className="font-medium">Row {row.rowNumber}</span> —{" "}
                      {row.errors.join(", ")}
                    </li>
                  ))}
                  {invalidRows.length > ERROR_LIST_CAP && (
                    <li className="text-[12px] text-red-600">
                      …and {invalidRows.length - ERROR_LIST_CAP} more.
                    </li>
                  )}
                </ul>
              </div>
            )}

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F8FAFC]">
                    {config.previewColumns.map((col) => (
                      <th
                        key={col.key}
                        className="whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500"
                      >
                        {col.header}
                      </th>
                    ))}
                    <th className="whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {builtRows.slice(0, PREVIEW_ROW_CAP).map((row) => (
                    <tr key={row.index} className="border-b border-slate-100 last:border-0">
                      {config.previewColumns.map((col) => (
                        <td key={col.key} className="px-4 py-2.5 text-[14px] text-slate-700">
                          {col.render(row.value)}
                        </td>
                      ))}
                      <td className="px-4 py-2.5">
                        {row.isValid ? (
                          <span className="inline-flex items-center gap-1 text-[13px] font-medium text-emerald-600">
                            <CheckCircle2 className="h-4 w-4" /> Valid
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[13px] font-medium text-red-600">
                            <XCircle className="h-4 w-4" /> Invalid
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {builtRows.length > PREVIEW_ROW_CAP && (
                <p className="border-t border-slate-100 px-4 py-2 text-[12px] text-slate-500">
                  Showing first {PREVIEW_ROW_CAP} of {builtRows.length} rows. All rows are validated
                  and imported.
                </p>
              )}
              {builtRows.length === 0 && (
                <p className="px-4 py-6 text-center text-[13px] text-slate-500">
                  No data rows were found after mapping.
                </p>
              )}
            </div>

            <Checkbox
              checked={importOnlyValid}
              onChange={setImportOnlyValid}
              label="Import only valid rows"
              hint="When unchecked, all errors must be fixed before importing."
            />
          </div>
        )}

        {/* STEP 4 — COMPLETE */}
        {step === 3 && result && (
          <div className="flex flex-col items-center justify-center gap-5 py-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
              <CheckCircle2 className="h-9 w-9 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Import Completed Successfully
              </h3>
              <p className="mt-1 text-[14px] text-slate-500">
                Your {entityLabelPlural} have been imported into this specification template.
              </p>
            </div>
            <div className="grid w-full max-w-md grid-cols-3 gap-3">
              <SummaryCard
                label={`${entityLabelPlural} Imported`}
                value={result.imported}
                tone="success"
              />
              <SummaryCard
                label={`${entityLabelPlural} Failed`}
                value={result.failed.length}
                tone="danger"
              />
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                  Time Taken
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                  {durationMs !== null ? `${(durationMs / 1000).toFixed(1)}s` : "—"}
                </p>
              </div>
            </div>
            {result.failed.length > 0 && (
              <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-4 text-left">
                <p className="text-[13px] font-semibold text-slate-900">Failed rows</p>
                <ul className="mt-2 flex flex-col gap-1">
                  {result.failed.slice(0, ERROR_LIST_CAP).map((f, i) => (
                    <li key={i} className="text-[13px] text-slate-600">
                      <span className="font-medium">Row {f.row}</span>
                      {f.fieldName ? ` (${f.fieldName})` : ""} — {f.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </MultiStepDialog>
  );
}

export { ArrowRight };
