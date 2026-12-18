import type { SpecificationTemplateField } from "@/types/specification-template";
import { DATA_TYPE_LABELS } from "./field-editor-dialog";

const HEADERS = [
  "Field Name",
  "Data Type",
  "Required",
  "Placeholder",
  "Default Value",
  "Dropdown Options",
  "Sort Order",
  "Unit Category",
  "Default Unit",
  "Allow Unit Change",
  "Min Value",
  "Max Value",
] as const;

function csvEscape(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

/**
 * Exports a template's fields to a CSV whose headers match the import wizard's
 * WareFlow field names, so an exported file round-trips back through import.
 * Unit ids are resolved to names via the provided lookup maps.
 */
export function exportSpecificationFieldsCsv(
  templateName: string,
  fields: SpecificationTemplateField[],
  unitCategoryNameById: Map<string, string>,
  unitNameById: Map<string, string>,
): void {
  const body = fields.map((f) => [
    f.fieldName,
    DATA_TYPE_LABELS[f.dataType],
    f.required ? "Yes" : "No",
    f.placeholder ?? "",
    f.defaultValue ?? "",
    (f.dropdownOptions ?? []).join(", "),
    String(f.sortOrder),
    f.unitCategoryId ? (unitCategoryNameById.get(f.unitCategoryId) ?? "") : "",
    f.defaultUnitId ? (unitNameById.get(f.defaultUnitId) ?? "") : "",
    f.allowUnitChange ? "Yes" : "No",
    f.minValue != null ? String(f.minValue) : "",
    f.maxValue != null ? String(f.maxValue) : "",
  ]);

  const csv = [HEADERS as readonly string[], ...body]
    .map((row) => row.map((v) => csvEscape(v)).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeName =
    templateName
      .trim()
      .replace(/[^\w-]+/g, "-")
      .toLowerCase() || "template";
  link.href = url;
  link.download = `${safeName}-fields.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
