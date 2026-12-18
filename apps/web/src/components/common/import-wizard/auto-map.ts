import { IGNORE_COLUMN, type ColumnMapping, type ImportFieldDef } from "./types";

/**
 * Normalizes a header/field name for fuzzy matching: lowercases, strips
 * spaces / underscores / hyphens, and drops a trailing plural "s".
 */
export function normalizeName(value: string): string {
  const collapsed = value.toLowerCase().replace(/[\s_-]+/g, "");
  return collapsed.endsWith("s") ? collapsed.slice(0, -1) : collapsed;
}

/**
 * Attempts to intelligently map detected spreadsheet headers onto the target
 * WareFlow fields. Matching ignores case, spaces, underscores, hyphens, and
 * plural forms, and also considers each field's synonyms. Each header is used
 * at most once. Unmatched fields default to IGNORE_COLUMN.
 */
export function autoMapColumns(
  headers: string[],
  fields: ImportFieldDef[],
): { mapping: ColumnMapping; autoMapped: Set<string> } {
  const normalizedHeaders = headers.map((header) => ({ header, norm: normalizeName(header) }));
  const usedHeaders = new Set<string>();
  const mapping: ColumnMapping = {};
  const autoMapped = new Set<string>();

  for (const field of fields) {
    const candidates = new Set(
      [field.label, field.key, ...(field.synonyms ?? [])].map(normalizeName),
    );
    const match = normalizedHeaders.find(
      (entry) => !usedHeaders.has(entry.header) && candidates.has(entry.norm),
    );

    if (match) {
      mapping[field.key] = match.header;
      usedHeaders.add(match.header);
      autoMapped.add(field.key);
    } else {
      mapping[field.key] = IGNORE_COLUMN;
    }
  }

  return { mapping, autoMapped };
}
