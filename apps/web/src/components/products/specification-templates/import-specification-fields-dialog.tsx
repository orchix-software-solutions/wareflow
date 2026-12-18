"use client";

import { useMemo } from "react";
import {
  ImportWizardDialog,
  type BuiltRow,
  type ImportConfig,
  type ImportFieldDef,
} from "@/components/common/import-wizard";
import {
  useImportSpecificationFields,
  useActiveUnits,
  type UnitOption,
} from "@/hooks/specification-templates";
import { useUnitCategories } from "@/hooks/unit-categories";
import type {
  ImportSpecificationFieldPayload,
  SpecificationFieldDataType,
} from "@/types/specification-template";
import { DATA_TYPE_LABELS } from "./field-editor-dialog";

/** One parsed + coerced field row while it moves through the wizard. */
interface ImportFieldRow {
  fieldName: string;
  dataType: SpecificationFieldDataType | null;
  rawDataType: string;
  required: boolean;
  placeholder: string | null;
  defaultValue: string | null;
  dropdownOptions: string[];
  sortOrder: number | null;
  unitCategoryId: string | null;
  unitCategoryName: string | null;
  defaultUnitId: string | null;
  defaultUnitName: string | null;
  allowUnitChange: boolean;
  minValue: number | null;
  maxValue: number | null;
}

/** WareFlow target fields. Note: spec fields have no "description" column, so it is not mapped. */
const IMPORT_FIELDS: ImportFieldDef[] = [
  {
    key: "fieldName",
    label: "Field Name",
    required: true,
    synonyms: [
      "name",
      "attribute",
      "productattribute",
      "field",
      "specname",
      "specification",
      "label",
    ],
  },
  {
    key: "dataType",
    label: "Data Type",
    required: true,
    synonyms: ["type", "datatype", "fieldtype", "kind"],
  },
  { key: "placeholder", label: "Placeholder", synonyms: ["hint", "hinttext", "example"] },
  { key: "defaultValue", label: "Default Value", synonyms: ["default", "defaultval", "defaults"] },
  { key: "required", label: "Required", synonyms: ["mandatory", "isrequired", "req"] },
  {
    key: "sortOrder",
    label: "Sort Order",
    synonyms: ["order", "sort", "position", "sequence", "sortorder"],
  },
  {
    key: "dropdownOptions",
    label: "Dropdown Options",
    synonyms: ["options", "values", "choices", "optionlist", "dropdownvalues", "option"],
  },
  {
    key: "unitCategory",
    label: "Unit Category",
    synonyms: ["category", "unitcat", "measurementcategory"],
  },
  {
    key: "defaultUnit",
    label: "Default Unit",
    synonyms: ["unit", "uom", "defaultuom", "baseunit"],
  },
  {
    key: "allowUnitChange",
    label: "Allow Unit Change",
    synonyms: ["unitchange", "changeunit", "allowchange"],
  },
  { key: "minValue", label: "Min Value", synonyms: ["min", "minimum", "minval"] },
  { key: "maxValue", label: "Max Value", synonyms: ["max", "maximum", "maxval"] },
];

const DATA_TYPE_ALIASES: Record<string, SpecificationFieldDataType> = {
  text: "text",
  string: "text",
  varchar: "text",
  textarea: "text",
  longtext: "text",
  description: "text",
  number: "number",
  integer: "number",
  int: "number",
  numeric: "number",
  decimal: "decimal",
  float: "decimal",
  double: "decimal",
  dropdown: "dropdown",
  select: "dropdown",
  choice: "dropdown",
  option: "dropdown",
  options: "dropdown",
  boolean: "boolean",
  bool: "boolean",
  checkbox: "boolean",
  yesno: "boolean",
  date: "date",
  datetime: "date",
};

const TRUE_VALUES = new Set(["true", "yes", "1", "mandatory", "required", "y"]);
const FALSE_VALUES = new Set(["false", "no", "0", "optional", "n"]);

function normalizeType(value: string): string {
  return value.toLowerCase().replace(/[\s_\-/]+/g, "");
}

interface UnitLookups {
  categoryByName: Map<string, { id: string; name: string }>;
  unitByKey: Map<string, UnitOption>;
}

function buildLookups(
  categories: { id: string; name: string }[],
  units: UnitOption[],
): UnitLookups {
  const categoryByName = new Map<string, { id: string; name: string }>();
  for (const c of categories) categoryByName.set(normalizeType(c.name), { id: c.id, name: c.name });
  const unitByKey = new Map<string, UnitOption>();
  for (const u of units) {
    unitByKey.set(normalizeType(u.name), u);
    unitByKey.set(normalizeType(u.shortCode), u);
  }
  return { categoryByName, unitByKey };
}

function makeBuildRow(lookups: UnitLookups) {
  return (
    raw: Record<string, string>,
  ): { value: ImportFieldRow; errors: string[]; isEmpty: boolean } => {
    const fieldName = (raw.fieldName ?? "").trim();
    const rawType = (raw.dataType ?? "").trim();
    const rawRequired = (raw.required ?? "").trim();
    const placeholder = (raw.placeholder ?? "").trim();
    const defaultValue = (raw.defaultValue ?? "").trim();
    const rawOptions = (raw.dropdownOptions ?? "").trim();
    const rawSort = (raw.sortOrder ?? "").trim();
    const rawCategory = (raw.unitCategory ?? "").trim();
    const rawUnit = (raw.defaultUnit ?? "").trim();
    const rawAllowChange = (raw.allowUnitChange ?? "").trim();
    const rawMin = (raw.minValue ?? "").trim();
    const rawMax = (raw.maxValue ?? "").trim();

    const empty =
      !fieldName &&
      !rawType &&
      !rawRequired &&
      !placeholder &&
      !defaultValue &&
      !rawOptions &&
      !rawSort &&
      !rawCategory &&
      !rawUnit &&
      !rawAllowChange &&
      !rawMin &&
      !rawMax;

    const errors: string[] = [];

    // Data type
    let dataType: SpecificationFieldDataType | null = null;
    if (!rawType) {
      if (!empty) errors.push("Missing Data Type");
    } else {
      dataType = DATA_TYPE_ALIASES[normalizeType(rawType)] ?? null;
      if (!dataType) errors.push("Invalid Data Type");
    }

    if (!fieldName && !empty) errors.push("Missing Field Name");

    const isNumeric = dataType === "number" || dataType === "decimal";

    // Required
    let required = false;
    const reqNorm = rawRequired.toLowerCase();
    if (reqNorm === "") required = false;
    else if (TRUE_VALUES.has(reqNorm)) required = true;
    else if (FALSE_VALUES.has(reqNorm)) required = false;
    else errors.push("Invalid Required value");

    // Dropdown options
    const dropdownOptions = rawOptions
      ? rawOptions
          .split(/[,;|]/)
          .map((o) => o.trim())
          .filter(Boolean)
      : [];
    if (dataType === "dropdown" && dropdownOptions.length === 0) {
      errors.push("Dropdown has no options");
    }

    // Default value sanity
    if (defaultValue) {
      if ((dataType === "number" || dataType === "decimal") && Number.isNaN(Number(defaultValue))) {
        errors.push("Invalid Default Value");
      } else if (
        dataType === "dropdown" &&
        dropdownOptions.length > 0 &&
        !dropdownOptions.includes(defaultValue)
      ) {
        errors.push("Invalid Default Value");
      }
    }

    // Sort order
    let sortOrder: number | null = null;
    if (rawSort) {
      const n = Number(rawSort);
      if (Number.isInteger(n) && n >= 0) sortOrder = n;
    }

    // Units + numeric bounds — number fields only
    let unitCategoryId: string | null = null;
    let unitCategoryName: string | null = null;
    let defaultUnitId: string | null = null;
    let defaultUnitName: string | null = null;
    let allowUnitChange = true;
    let minValue: number | null = null;
    let maxValue: number | null = null;

    const hasUnitData = Boolean(rawCategory || rawUnit || rawMin || rawMax);
    if (!isNumeric && hasUnitData) {
      errors.push("Units and min/max are only allowed on number fields");
    } else if (isNumeric) {
      if (rawCategory) {
        const cat = lookups.categoryByName.get(normalizeType(rawCategory));
        if (!cat) errors.push("Unknown Unit Category");
        else {
          unitCategoryId = cat.id;
          unitCategoryName = cat.name;
        }
      }
      if (rawUnit) {
        const unit = lookups.unitByKey.get(normalizeType(rawUnit));
        if (!unit) {
          errors.push("Unknown Default Unit");
        } else {
          defaultUnitId = unit.id;
          defaultUnitName = unit.name;
          if (unitCategoryId && unit.categoryId !== unitCategoryId) {
            errors.push("Default unit not in category");
          }
        }
        if (!rawCategory) errors.push("Default unit requires a unit category");
      }

      const acNorm = rawAllowChange.toLowerCase();
      if (acNorm === "") allowUnitChange = true;
      else if (TRUE_VALUES.has(acNorm)) allowUnitChange = true;
      else if (FALSE_VALUES.has(acNorm)) allowUnitChange = false;
      else errors.push("Invalid Allow Unit Change value");

      if (rawMin) {
        const n = Number(rawMin);
        if (Number.isNaN(n)) errors.push("Invalid Min Value");
        else minValue = n;
      }
      if (rawMax) {
        const n = Number(rawMax);
        if (Number.isNaN(n)) errors.push("Invalid Max Value");
        else maxValue = n;
      }
      if (minValue !== null && maxValue !== null && maxValue < minValue) {
        errors.push("Max value less than min value");
      }
    }

    return {
      value: {
        fieldName,
        dataType,
        rawDataType: rawType,
        required,
        placeholder: placeholder || null,
        defaultValue: defaultValue || null,
        dropdownOptions,
        sortOrder,
        unitCategoryId,
        unitCategoryName,
        defaultUnitId,
        defaultUnitName,
        allowUnitChange,
        minValue,
        maxValue,
      },
      errors,
      isEmpty: empty,
    };
  };
}

function crossValidate(rows: BuiltRow<ImportFieldRow>[]): void {
  const nameCounts = new Map<string, number>();
  const sortCounts = new Map<number, number>();
  for (const row of rows) {
    const name = row.value.fieldName.toLowerCase();
    if (name) nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
    if (row.value.sortOrder !== null) {
      sortCounts.set(row.value.sortOrder, (sortCounts.get(row.value.sortOrder) ?? 0) + 1);
    }
  }
  for (const row of rows) {
    const name = row.value.fieldName.toLowerCase();
    if (name && (nameCounts.get(name) ?? 0) > 1 && !row.errors.includes("Duplicate Field Name")) {
      row.errors.push("Duplicate Field Name");
    }
    if (
      row.value.sortOrder !== null &&
      (sortCounts.get(row.value.sortOrder) ?? 0) > 1 &&
      !row.errors.includes("Duplicate Sort Order")
    ) {
      row.errors.push("Duplicate Sort Order");
    }
  }
}

const dash = <span className="text-slate-400">—</span>;

const PREVIEW_COLUMNS: ImportConfig<ImportFieldRow>["previewColumns"] = [
  {
    key: "fieldName",
    header: "Field Name",
    render: (row) =>
      row.fieldName ? <span className="font-medium text-slate-900">{row.fieldName}</span> : dash,
  },
  {
    key: "dataType",
    header: "Data Type",
    render: (row) =>
      row.dataType ? (
        DATA_TYPE_LABELS[row.dataType]
      ) : (
        <span className="text-red-500">{row.rawDataType || "—"}</span>
      ),
  },
  { key: "required", header: "Required", render: (row) => (row.required ? "Yes" : "No") },
  { key: "unitCategory", header: "Unit Category", render: (row) => row.unitCategoryName ?? dash },
  { key: "defaultUnit", header: "Default Unit", render: (row) => row.defaultUnitName ?? dash },
  { key: "minValue", header: "Min", render: (row) => row.minValue ?? dash },
  { key: "maxValue", header: "Max", render: (row) => row.maxValue ?? dash },
  { key: "sortOrder", header: "Sort Order", render: (row) => row.sortOrder ?? dash },
];

function toPayload(row: ImportFieldRow): ImportSpecificationFieldPayload {
  return {
    fieldName: row.fieldName,
    dataType: row.dataType as SpecificationFieldDataType,
    required: row.required,
    placeholder: row.placeholder ?? undefined,
    defaultValue: row.defaultValue ?? undefined,
    dropdownOptions: row.dataType === "dropdown" ? row.dropdownOptions : undefined,
    allowUnitChange: row.allowUnitChange,
    ...(row.sortOrder !== null ? { sortOrder: row.sortOrder } : {}),
    ...(row.unitCategoryId ? { unitCategoryId: row.unitCategoryId } : {}),
    ...(row.defaultUnitId ? { defaultUnitId: row.defaultUnitId } : {}),
    ...(row.minValue !== null ? { minValue: row.minValue } : {}),
    ...(row.maxValue !== null ? { maxValue: row.maxValue } : {}),
  };
}

interface ImportSpecificationFieldsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Backend mode — import straight into a saved template by id. */
  templateId?: string;
  /**
   * Local mode — hand the validated fields back to the caller (e.g. the
   * create/edit form's field builder) instead of hitting the API.
   * Takes precedence over `templateId` when provided.
   */
  onImportLocal?: (fields: ImportSpecificationFieldPayload[]) => void;
}

export function ImportSpecificationFieldsDialog({
  open,
  onOpenChange,
  templateId,
  onImportLocal,
}: ImportSpecificationFieldsDialogProps) {
  const { mutateAsync } = useImportSpecificationFields(templateId ?? "");
  const { data: categoriesPage } = useUnitCategories({
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const { data: activeUnits = [] } = useActiveUnits(open);

  const lookups = useMemo(
    () => buildLookups(categoriesPage?.data ?? [], activeUnits),
    [categoriesPage, activeUnits],
  );

  const config = useMemo<ImportConfig<ImportFieldRow>>(
    () => ({
      fields: IMPORT_FIELDS,
      buildRow: makeBuildRow(lookups),
      crossValidate,
      previewColumns: PREVIEW_COLUMNS,
      entityLabel: "field",
      onImport: async (rows) => {
        const payload = rows.map(toPayload);
        if (onImportLocal) {
          onImportLocal(payload);
          return { imported: payload.length, failed: [] };
        }
        const result = await mutateAsync(payload);
        return { imported: result.imported, failed: result.failed };
      },
    }),
    [lookups, mutateAsync, onImportLocal],
  );

  return (
    <ImportWizardDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Import Specification Fields"
      description="Import specification fields from an Excel or CSV file. Upload your file, map its columns, preview the data, validate it, and import all fields into this specification template."
      config={config}
      onViewEntities={() => onOpenChange(false)}
    />
  );
}
