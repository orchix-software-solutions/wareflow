import * as XLSX from "xlsx";
import type { ParsedSheet } from "./types";

/** Ensures every header is a non-empty, unique string. */
function normalizeHeaders(rawHeaders: unknown[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((raw, index) => {
    let header = String(raw ?? "").trim();
    if (!header) header = `Column ${index + 1}`;
    const count = seen.get(header) ?? 0;
    seen.set(header, count + 1);
    return count === 0 ? header : `${header} (${count + 1})`;
  });
}

/**
 * Parses the FIRST worksheet of an XLSX / XLS / CSV file, using the first row
 * as headers. Runs off the main render path (awaits the file read) so large
 * files do not block interaction while loading.
 */
export async function parseSpreadsheet(file: File): Promise<ParsedSheet> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });

  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error("The file does not contain any worksheets.");
  }

  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error("The first worksheet could not be read.");
  }

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    blankrows: false,
    defval: "",
    raw: false,
  });

  if (matrix.length === 0) {
    throw new Error("The worksheet is empty.");
  }

  const headers = normalizeHeaders(matrix[0] ?? []);
  const rows = matrix.slice(1).map((row) => {
    const cells = row as unknown[];
    const record: Record<string, string> = {};
    headers.forEach((header, i) => {
      record[header] = String(cells[i] ?? "").trim();
    });
    return record;
  });

  return {
    fileName: file.name,
    fileSize: file.size,
    sheetName,
    headers,
    rows,
    rowCount: rows.length,
    columnCount: headers.length,
  };
}
