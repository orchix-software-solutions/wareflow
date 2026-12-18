import type { ReactNode } from "react";

/** Sentinel mapping value meaning "do not map this WareFlow field to any column". */
export const IGNORE_COLUMN = "__ignore__";

/** A target WareFlow field that imported spreadsheet columns map into. */
export interface ImportFieldDef {
  key: string;
  label: string;
  required?: boolean;
  /** Extra header names used for intelligent auto-mapping (matched normalized). */
  synonyms?: string[];
}

/** Result of parsing the uploaded spreadsheet's first worksheet. */
export interface ParsedSheet {
  fileName: string;
  fileSize: number;
  sheetName: string;
  headers: string[];
  /** Data rows keyed by header string. */
  rows: Record<string, string>[];
  rowCount: number;
  columnCount: number;
}

/** Maps a WareFlow field key → a detected header (or IGNORE_COLUMN). */
export type ColumnMapping = Record<string, string>;

/** One row after mapping + validation. */
export interface BuiltRow<TRow> {
  /** 0-based index within the data rows. */
  index: number;
  /** 1-based spreadsheet row number (accounts for the header row). */
  rowNumber: number;
  value: TRow;
  errors: string[];
  isValid: boolean;
}

/** Outcome returned by the import submit handler / backend. */
export interface ImportResult {
  imported: number;
  failed: { row: number; fieldName: string | null; reason: string }[];
}

/** A preview-table column definition. */
export interface ImportPreviewColumn<TRow> {
  key: string;
  header: string;
  render: (row: TRow) => ReactNode;
}

/**
 * Config that makes the import wizard reusable across modules
 * (products, suppliers, units, BOM components, …). No entity-specific
 * logic lives in the wizard itself — only here.
 */
export interface ImportConfig<TRow> {
  /** WareFlow target fields shown in the mapping step. */
  fields: ImportFieldDef[];
  /**
   * Build + validate one row from mapped raw cell values (keyed by field key).
   * Return `isEmpty: true` for completely blank rows so they are skipped.
   */
  buildRow: (
    raw: Record<string, string>,
    ctx: { index: number },
  ) => {
    value: TRow;
    errors: string[];
    isEmpty: boolean;
  };
  /** Cross-row validation (e.g. duplicate detection). Mutates each row's `errors`. */
  crossValidate?: (rows: BuiltRow<TRow>[]) => void;
  /** Columns rendered in the preview table. */
  previewColumns: ImportPreviewColumn<TRow>[];
  /** Submit the chosen rows; resolves with the import outcome. */
  onImport: (rows: TRow[]) => Promise<ImportResult>;
  /** Optional label describing what is being imported, e.g. "field". */
  entityLabel?: string;
}
