/**
 * Shared HTML document template for all printable/PDF business documents
 * (Purchase Orders today; Invoices, Quotations, Sales Orders, Goods Receipts
 * later). Callers build a `DocumentTemplateData` from their own domain data
 * and pass it to `renderDocumentHtml`. This file has zero knowledge of any
 * specific document type — keep it that way; PO-specific mapping lives in
 * the purchase-orders module.
 */

export interface DocumentCompany {
  name: string;
  addressLines: string[];
  phone?: string;
  email?: string;
  website?: string;
  taxId?: string;
  /** Data URI (or fetchable URL) for the logo <img src>. Omit to render no logo. */
  logoUrl?: string | null;
}

export interface DocumentParty {
  /** e.g. "Supplier", "Customer" */
  label: string;
  name: string;
  /** When true, renders name as a bold heading above addressLines and fields. */
  showNameHeader?: boolean;
  contactPerson?: string | null;
  addressLines?: string[];
  /** Structured key-value pairs rendered as "Label: Value" rows in the party box. */
  fields?: Array<{ label: string; value: string }>;
}

export interface DocumentMetaField {
  label: string;
  value: string;
}

export interface DocumentColumn {
  label: string;
  align?: "left" | "right" | "center";
}

export interface DocumentSummaryLine {
  label: string;
  value: string;
  emphasize?: boolean;
}

/** An extra titled table rendered after the main line-items table (e.g. a QC report). */
export interface DocumentExtraTable {
  title: string;
  columns: DocumentColumn[];
  rows: (string | number)[][];
}

export interface DocumentTemplateData {
  /** e.g. "PURCHASE ORDER", "INVOICE" */
  documentTypeLabel: string;
  documentNumber: string;
  status?: string;
  company: DocumentCompany;
  party: DocumentParty;
  /** e.g. a delivery warehouse. Optional — not every document type has one. */
  secondaryParty?: DocumentParty;
  metaFields: DocumentMetaField[];
  /** Rendered in the header's right column (PO No, PO Date, etc.). Overrides the plain documentNumber line. */
  headerMeta?: DocumentMetaField[];
  columns: DocumentColumn[];
  rows: (string | number)[][];
  /** Optional titled tables rendered after the main table (e.g. a Quality Control report). */
  extraTables?: DocumentExtraTable[];
  summary: DocumentSummaryLine[];
  notes?: string | null;
  /** When true, renders an "Authorized Signatory" block at the bottom right. */
  showSignature?: boolean;
}

export interface CurrencyFormat {
  symbol: string;
  position: "before" | "after" | string;
  decimalPlaces: number;
}

/** Formats a money amount using the app's general currency settings — never hardcode "$" or 2 decimals. */
export function formatMoney(amount: number, format: CurrencyFormat): string {
  const formatted = amount.toFixed(format.decimalPlaces);
  return format.position === "after"
    ? `${formatted}${format.symbol}`
    : `${format.symbol}${formatted}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderAddressLines(lines: string[] | undefined): string {
  if (!lines || lines.length === 0) return "";
  return lines
    .filter(Boolean)
    .map((line) => `<div>${escapeHtml(line)}</div>`)
    .join("");
}

function alignStyle(align: DocumentColumn["align"]): string {
  if (align === "right") return "text-align:right;";
  if (align === "center") return "text-align:center;";
  return "text-align:left;";
}

function renderPartyBlock(p: DocumentParty): string {
  if (p.fields && p.fields.length > 0) {
    const fieldRows = p.fields
      .map(
        (f) =>
          `<div class="party-field"><strong>${escapeHtml(f.label)}</strong> - ${escapeHtml(f.value)}</div>`,
      )
      .join("");
    return `
    <div class="party-block party-boxed">
      <div class="party-header">${escapeHtml(p.label)}</div>
      <div class="party-body">
        ${p.showNameHeader ? `<div class="party-name">${escapeHtml(p.name)}</div>` : ""}
        ${p.showNameHeader ? renderAddressLines(p.addressLines) : ""}
        ${fieldRows}
      </div>
    </div>`;
  }
  return `
    <div class="party-block">
      <div class="block-title">${escapeHtml(p.label)}</div>
      <div class="party-name">${escapeHtml(p.name)}</div>
      ${p.contactPerson ? `<div>${escapeHtml(p.contactPerson)}</div>` : ""}
      ${renderAddressLines(p.addressLines)}
    </div>`;
}

function renderDataTable(columns: DocumentColumn[], rows: (string | number)[][]): string {
  const head = columns
    .map((col) => `<th style="${alignStyle(col.align)}">${escapeHtml(col.label)}</th>`)
    .join("");
  const body = rows
    .map((row) => {
      const cells = row
        .map(
          (cell, i) =>
            `<td style="${alignStyle(columns[i]?.align)}">${escapeHtml(String(cell))}</td>`,
        )
        .join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");
  return `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

export function renderDocumentHtml(data: DocumentTemplateData): string {
  const { company, party, secondaryParty, columns, rows, summary, metaFields } = data;

  const mainTable = renderDataTable(columns, rows);

  const extraTablesHtml = (data.extraTables ?? [])
    .filter((t) => t.rows.length > 0)
    .map(
      (t) =>
        `<div class="extra-section"><div class="section-title">${escapeHtml(t.title)}</div>${renderDataTable(t.columns, t.rows)}</div>`,
    )
    .join("");

  const metaRows = metaFields
    .map(
      (f) =>
        `<div class="meta-row"><span class="meta-label">${escapeHtml(f.label)}</span><span class="meta-value">${escapeHtml(f.value)}</span></div>`,
    )
    .join("");

  const summaryRows = summary
    .map(
      (s) =>
        `<div class="summary-row${s.emphasize ? " summary-total" : ""}"><span>${escapeHtml(s.label)}</span><span>${escapeHtml(s.value)}</span></div>`,
    )
    .join("");

  const partyBlock = renderPartyBlock(party);
  const secondaryPartyBlock = secondaryParty ? renderPartyBlock(secondaryParty) : "";

  const notesBlock = data.notes
    ? `<div class="notes"><div class="block-title">Notes</div><p>${escapeHtml(data.notes)}</p></div>`
    : "";

  const headerMetaHtml = data.headerMeta
    ? data.headerMeta
        .map(
          (f) =>
            `<div class="header-meta-row"><span class="header-meta-label">${escapeHtml(f.label)}</span><span class="header-meta-value">${escapeHtml(f.value)}</span></div>`,
        )
        .join("")
    : `<div class="doc-number">${escapeHtml(data.documentNumber)}</div>`;

  const signatureBlock = data.showSignature
    ? `<div class="signature-section">
        <div class="signature-box">
          <div class="sig-label">Authorized Signatory</div>
        </div>
      </div>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="color-scheme" content="light" />
<title>${escapeHtml(data.documentTypeLabel)} ${escapeHtml(data.documentNumber)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap">
<style>
  * { box-sizing: border-box; }
  html, body { background: #ffffff; }
  body {
    font-family: "Poppins", "Segoe UI", system-ui, -apple-system, sans-serif;
    color: #0f172a;
    margin: 0;
    padding: 32px 40px;
    font-size: 13px;
    line-height: 1.5;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-bottom: 2px solid #2568B8;
    padding-bottom: 16px;
    margin-bottom: 20px;
  }
  .company-logo {
    max-height: 56px;
    max-width: 200px;
    margin-bottom: 8px;
    display: block;
  }
  .company-name {
    font-size: 18px;
    font-weight: 700;
    color: #081632;
  }
  .company-details {
    color: #475569;
    font-size: 12px;
    margin-top: 4px;
  }
  .doc-title-block {
    text-align: right;
  }
  .doc-title {
    font-size: 26px;
    font-weight: 800;
    letter-spacing: 2px;
    color: #0f172a;
    text-transform: uppercase;
    margin-bottom: 8px;
  }
  .header-meta-row {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    margin-bottom: 3px;
    font-size: 12px;
  }
  .header-meta-label {
    color: #64748b;
    min-width: 70px;
    text-align: right;
  }
  .header-meta-value {
    font-weight: 700;
    color: #0f172a;
    min-width: 100px;
    text-align: right;
  }
  .doc-number {
    font-size: 14px;
    color: #0f172a;
    margin-top: 4px;
    font-weight: 600;
  }
  .status-badge {
    display: inline-block;
    margin-top: 8px;
    padding: 4px 12px;
    border-radius: 999px;
    background: #EEF3FB;
    color: #1A4A8F;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }
  .meta-section {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 20px;
  }
  /* Plain party block (legacy / no fields) */
  .party-block {
    flex: 1;
  }
  /* Boxed party block with blue header */
  .party-boxed {
    border: 1px solid #CBD5E1;
    border-radius: 3px;
    overflow: hidden;
  }
  .party-header {
    background: #2568B8;
    color: #ffffff;
    padding: 6px 10px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.4px;
  }
  .party-body {
    padding: 10px 12px;
  }
  .party-field {
    font-size: 12px;
    margin-bottom: 3px;
    color: #0f172a;
  }
  .party-field strong {
    font-weight: 700;
  }
  .meta-block {
    flex: 1;
  }
  .block-title {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    color: #94A3B8;
    letter-spacing: 0.4px;
    margin-bottom: 6px;
  }
  .party-name {
    font-weight: 700;
    font-size: 13px;
    color: #081632;
    margin-bottom: 2px;
  }
  .meta-row {
    display: flex;
    justify-content: space-between;
    padding: 3px 0;
    border-bottom: 1px dashed #E2E8F0;
  }
  .meta-label {
    color: #64748b;
  }
  .meta-value {
    font-weight: 600;
    color: #0f172a;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 16px;
  }
  thead th {
    background: #2568B8;
    color: #ffffff;
    padding: 8px 10px;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }
  tbody td {
    padding: 7px 10px;
    border-bottom: 1px solid #E2E8F0;
    font-size: 12px;
  }
  tbody tr:nth-child(even) {
    background: #F8FAFC;
  }
  .extra-section {
    margin-bottom: 16px;
    break-inside: avoid;
  }
  .section-title {
    font-size: 13px;
    font-weight: 700;
    color: #081632;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    padding-bottom: 6px;
    margin-bottom: 8px;
    border-bottom: 2px solid #2568B8;
  }
  .summary-block {
    width: 300px;
    margin-left: auto;
    margin-bottom: 24px;
    border: 1px solid #E2E8F0;
    border-radius: 3px;
    overflow: hidden;
  }
  .summary-row {
    display: flex;
    justify-content: space-between;
    padding: 6px 12px;
    color: #475569;
    font-size: 12px;
    border-bottom: 1px solid #F1F5F9;
  }
  .summary-total {
    background: #081632;
    color: #ffffff;
    font-weight: 800;
    font-size: 13px;
    border-bottom: none;
  }
  .notes {
    border-top: 1px solid #E2E8F0;
    padding-top: 12px;
    color: #475569;
  }
  .notes p {
    white-space: pre-wrap;
  }
  .signature-section {
    position: fixed;
    bottom: 40px;
    right: 40px;
  }
  .signature-box {
    min-width: 200px;
    text-align: center;
  }
  .sig-label {
    font-size: 11px;
    color: #64748b;
    border-top: 1px solid #CBD5E1;
    padding-top: 6px;
  }
</style>
</head>
<body>
  <div class="header">
    <div>
      ${company.logoUrl ? `<img class="company-logo" src="${company.logoUrl}" />` : ""}
      <div class="company-name">${escapeHtml(company.name)}</div>
      <div class="company-details">
        ${renderAddressLines(company.addressLines)}
        ${company.phone ? `<div>${escapeHtml(company.phone)}</div>` : ""}
        ${company.email ? `<div>${escapeHtml(company.email)}</div>` : ""}
        ${company.website ? `<div>${escapeHtml(company.website)}</div>` : ""}
        ${company.taxId ? `<div>Tax ID: ${escapeHtml(company.taxId)}</div>` : ""}
      </div>
    </div>
    <div class="doc-title-block">
      <div class="doc-title">${escapeHtml(data.documentTypeLabel)}</div>
      ${headerMetaHtml}
      ${data.status ? `<div class="status-badge">${escapeHtml(data.status)}</div>` : ""}
    </div>
  </div>

  <div class="meta-section">
    ${partyBlock}
    ${secondaryPartyBlock}
    ${metaFields.length > 0 ? `<div class="meta-block"><div class="block-title">Details</div>${metaRows}</div>` : ""}
  </div>

  ${mainTable}

  ${extraTablesHtml}

  ${summary.length > 0 ? `<div class="summary-block">${summaryRows}</div>` : ""}

  ${notesBlock}
  ${signatureBlock}
</body>
</html>`;
}
