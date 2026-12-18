import { BadRequestError, NotFoundError } from "@/core";
import { buildPaginationMeta } from "@/types/common";
import { generateNextId } from "@/modules/id-configurations/id-configurations.service";
import {
  renderDocumentHtml,
  renderHtmlToPdf,
  fetchImageAsDataUri,
  formatMoney,
  getEmailService,
  evolutionApiService,
  type DocumentTemplateData,
} from "@/infra";
import { getCompanySettings } from "@/modules/company/company.service";
import { getGeneralSettings } from "@/modules/general/general.service";
import { findWhatsAppSession, whatsappInstanceName } from "@/modules/whatsapp/whatsapp.repository";
import type { NewQuotationItem } from "@wareflow/db";
import type {
  QuotationResponse,
  QuotationItemResponse,
  PaginatedQuotations,
} from "./quotations.types";
import type {
  CreateQuotationInput,
  UpdateQuotationInput,
  ListQuotationsQuery,
  QuotationItemInput,
  QuotationStatus,
  SendQuotationEmailInput,
  SendQuotationWhatsAppInput,
} from "./quotations.validator";
import * as repo from "./quotations.repository";
import type { QuotationWithNames, QuotationItemWithProduct } from "./quotations.repository";

const TERMINAL_STATUSES: QuotationStatus[] = ["accepted", "rejected", "expired", "cancelled"];

function formatDate(val: string | Date | null | undefined): string {
  if (!val) return "-";
  return new Date(val).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// Date stored as YYYY-MM-DD string in the DB (pg `date` type)
function toDateString(d: Date | string | null | undefined): string | null {
  if (!d) return null;
  if (typeof d === "string") return d;
  return d.toISOString().slice(0, 10);
}

interface ComputedItem {
  values: Omit<NewQuotationItem, "quotationId">;
  lineTotal: number;
}

interface ComputedTotals {
  items: ComputedItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
}

function computeItems(inputs: QuotationItemInput[]): ComputedTotals {
  let subtotal = 0;
  let discountAmount = 0;
  let taxAmount = 0;

  const items = inputs.map((item) => {
    const lineSubtotal = item.quantity * item.unitPrice;
    const taxable = lineSubtotal - item.discountAmount;
    const tax = (taxable * item.taxRate) / 100;
    const lineTotal = taxable + tax;

    subtotal += lineSubtotal;
    discountAmount += item.discountAmount;
    taxAmount += tax;

    const values: Omit<NewQuotationItem, "quotationId"> = {
      productId: item.productId,
      sku: item.sku,
      description: item.description ?? null,
      quantity: item.quantity,
      unit: item.unit,
      unitPrice: String(item.unitPrice),
      discountAmount: String(item.discountAmount),
      taxRate: String(item.taxRate),
      lineTotal: String(lineTotal),
    };

    return { values, lineTotal };
  });

  return { items, subtotal, discountAmount, taxAmount };
}

function toItemResponse(row: QuotationItemWithProduct): QuotationItemResponse {
  return {
    id: row.id,
    productId: row.productId,
    productName: row.productName ?? "",
    sku: row.sku,
    description: row.description ?? null,
    quantity: row.quantity,
    unit: row.unit,
    unitPrice: Number(row.unitPrice),
    discountAmount: Number(row.discountAmount),
    taxRate: Number(row.taxRate),
    lineTotal: Number(row.lineTotal),
  };
}

function toResponse(row: QuotationWithNames, items: QuotationItemWithProduct[]): QuotationResponse {
  return {
    id: row.id,
    quotationNumber: row.quotationNumber,
    status: row.status,
    customerId: row.customerId,
    customerName: row.customerName ?? "",
    customerEmail: row.customerEmail ?? null,
    customerPhone: row.customerPhone ?? null,
    customerCompany: row.customerCompany ?? null,
    salesPersonId: row.salesPersonId ?? null,
    salesPersonName: row.salesPersonName ?? null,
    issueDate:
      typeof row.issueDate === "string"
        ? row.issueDate
        : (row.issueDate as Date).toISOString().slice(0, 10),
    expiryDate: row.expiryDate
      ? typeof row.expiryDate === "string"
        ? row.expiryDate
        : (row.expiryDate as Date).toISOString().slice(0, 10)
      : null,
    reference: row.reference ?? null,
    notes: row.notes ?? null,
    termsAndConditions: row.termsAndConditions ?? null,
    subtotal: Number(row.subtotal),
    discountAmount: Number(row.discountAmount),
    taxAmount: Number(row.taxAmount),
    total: Number(row.total),
    items: items.map(toItemResponse),
    createdBy: row.createdBy ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listQuotationsService(
  query: ListQuotationsQuery,
): Promise<PaginatedQuotations> {
  const { rows, total, summary } = await repo.listQuotations({
    page: query.page,
    limit: query.limit,
    search: query.search,
    status: query.status,
    customerId: query.customerId,
    salesPersonId: query.salesPersonId,
    dateFrom: query.dateFrom,
    dateTo: query.dateTo,
    sort: query.sort,
    order: query.order,
  });

  return {
    data: rows.map((r) => toResponse(r, [])),
    meta: buildPaginationMeta(total, query.page, query.limit),
    summary,
  };
}

export async function getQuotationService(id: string): Promise<QuotationResponse> {
  const row = await repo.findQuotationById(id);
  if (!row) throw new NotFoundError("Quotation", id);
  const items = await repo.findItemsForQuotation(id);
  return toResponse(row, items);
}

export async function createQuotationService(
  input: CreateQuotationInput,
  userId: string | undefined,
): Promise<QuotationResponse> {
  const { items, subtotal, discountAmount, taxAmount } = computeItems(input.items);
  const total = subtotal - discountAmount + taxAmount;

  const quotationNumber = await generateNextId("quotations");
  if (!quotationNumber) {
    throw new BadRequestError(
      'Quotation numbering is disabled. Enable it under Settings > ID Configuration for "quotations".',
    );
  }

  const created = await repo.insertQuotationWithItems(
    {
      quotationNumber,
      customerId: input.customerId,
      salesPersonId: input.salesPersonId ?? null,
      status: "draft",
      issueDate: toDateString(input.issueDate) as string,
      expiryDate: toDateString(input.expiryDate) ?? null,
      reference: input.reference ?? null,
      notes: input.notes ?? null,
      termsAndConditions: input.termsAndConditions ?? null,
      subtotal: String(subtotal),
      discountAmount: String(discountAmount),
      taxAmount: String(taxAmount),
      total: String(total),
      createdBy: userId ?? null,
    },
    items.map((i) => i.values),
  );

  return getQuotationService(created.id);
}

export async function updateQuotationService(
  id: string,
  input: UpdateQuotationInput,
): Promise<QuotationResponse> {
  const existing = await repo.findQuotationById(id);
  if (!existing) throw new NotFoundError("Quotation", id);

  if (existing.status !== "draft") {
    throw new BadRequestError(
      `Only draft quotations can be edited (current status: "${existing.status}").`,
    );
  }

  const changes: Parameters<typeof repo.updateQuotation>[1] = {};
  if (input.customerId !== undefined) changes.customerId = input.customerId;
  if (input.salesPersonId !== undefined) changes.salesPersonId = input.salesPersonId ?? null;
  if (input.issueDate !== undefined) changes.issueDate = toDateString(input.issueDate) as string;
  if (input.expiryDate !== undefined) changes.expiryDate = toDateString(input.expiryDate) ?? null;
  if (input.reference !== undefined) changes.reference = input.reference ?? null;
  if (input.notes !== undefined) changes.notes = input.notes ?? null;
  if (input.termsAndConditions !== undefined)
    changes.termsAndConditions = input.termsAndConditions ?? null;

  let itemValues: Omit<NewQuotationItem, "quotationId">[] | undefined;
  if (input.items) {
    const { items, subtotal, discountAmount, taxAmount } = computeItems(input.items);
    const total = subtotal - discountAmount + taxAmount;
    itemValues = items.map((i) => i.values);
    changes.subtotal = String(subtotal);
    changes.discountAmount = String(discountAmount);
    changes.taxAmount = String(taxAmount);
    changes.total = String(total);
  }

  await repo.updateQuotation(id, changes, itemValues);
  return getQuotationService(id);
}

export async function duplicateQuotationService(
  id: string,
  userId: string | undefined,
): Promise<QuotationResponse> {
  const original = await getQuotationService(id);

  const quotationNumber = await generateNextId("quotations");
  if (!quotationNumber) {
    throw new BadRequestError(
      'Quotation numbering is disabled. Enable it under Settings > ID Configuration for "quotations".',
    );
  }

  const today = new Date().toISOString().slice(0, 10);

  const created = await repo.insertQuotationWithItems(
    {
      quotationNumber,
      customerId: original.customerId,
      salesPersonId: original.salesPersonId ?? null,
      status: "draft",
      issueDate: today,
      expiryDate: null,
      reference: original.reference ?? null,
      notes: original.notes ?? null,
      termsAndConditions: original.termsAndConditions ?? null,
      subtotal: String(original.subtotal),
      discountAmount: String(original.discountAmount),
      taxAmount: String(original.taxAmount),
      total: String(original.total),
      createdBy: userId ?? null,
    },
    original.items.map((item) => ({
      productId: item.productId,
      sku: item.sku,
      description: item.description ?? null,
      quantity: item.quantity,
      unit: item.unit,
      unitPrice: String(item.unitPrice),
      discountAmount: String(item.discountAmount),
      taxRate: String(item.taxRate),
      lineTotal: String(item.lineTotal),
    })),
  );

  return getQuotationService(created.id);
}

export async function cancelQuotationService(id: string): Promise<QuotationResponse> {
  const existing = await repo.findQuotationById(id);
  if (!existing) throw new NotFoundError("Quotation", id);

  if (TERMINAL_STATUSES.includes(existing.status as QuotationStatus)) {
    throw new BadRequestError(`Quotation is already "${existing.status}" and cannot be cancelled.`);
  }

  await repo.updateQuotation(id, { status: "cancelled" });
  return getQuotationService(id);
}

export async function deleteQuotationService(id: string): Promise<void> {
  const existing = await repo.findQuotationById(id);
  if (!existing) throw new NotFoundError("Quotation", id);

  if (existing.status !== "draft") {
    throw new BadRequestError(
      `Only draft quotations can be deleted (current status: "${existing.status}").`,
    );
  }

  await repo.softDeleteQuotation(id);
}

async function buildQuotationDocumentData(id: string): Promise<{
  data: DocumentTemplateData;
  quotationNumber: string;
}> {
  const [quotation, company, general] = await Promise.all([
    getQuotationService(id),
    getCompanySettings(),
    getGeneralSettings(),
  ]);

  const currency = {
    symbol: general.currencySymbol,
    position: general.currencyPosition,
    decimalPlaces: Number(general.decimalPlaces),
  };
  const money = (amount: number) => formatMoney(amount, currency);

  const logoDataUri = company.logoUrl ? await fetchImageAsDataUri(company.logoUrl) : null;

  const companyAddressLines = [
    company.addressLine1,
    company.addressLine2,
    [company.city, company.state, company.postalCode].filter(Boolean).join(", "),
    company.country,
  ].filter((line): line is string => Boolean(line));

  const billingFields: Array<{ label: string; value: string }> = [
    { label: "Customer Name", value: quotation.customerName || "-" },
    { label: "Company", value: quotation.customerCompany || "-" },
    { label: "Email", value: quotation.customerEmail || "-" },
    { label: "Phone", value: quotation.customerPhone || "-" },
  ];

  const headerMeta = [
    { label: "Quotation No.", value: quotation.quotationNumber },
    { label: "Issue Date", value: formatDate(quotation.issueDate) },
    ...(quotation.expiryDate
      ? [{ label: "Expiry Date", value: formatDate(quotation.expiryDate) }]
      : []),
    ...(quotation.reference ? [{ label: "Reference", value: quotation.reference }] : []),
    ...(quotation.salesPersonName
      ? [{ label: "Sales Person", value: quotation.salesPersonName }]
      : []),
  ];

  const summaryRows = [
    { label: "Subtotal", value: money(quotation.subtotal) },
    { label: "Discount", value: money(quotation.discountAmount) },
    { label: "Tax", value: money(quotation.taxAmount) },
    { label: "Grand Total", value: money(quotation.total), emphasize: true },
  ];

  const notesBlock =
    [
      quotation.notes,
      quotation.termsAndConditions ? `Terms & Conditions:\n${quotation.termsAndConditions}` : null,
    ]
      .filter(Boolean)
      .join("\n\n") || null;

  const data: DocumentTemplateData = {
    documentTypeLabel: "QUOTATION",
    documentNumber: quotation.quotationNumber,
    company: {
      name: company.companyName || "Company",
      addressLines: companyAddressLines,
      logoUrl: logoDataUri,
    },
    party: {
      label: "BILL TO",
      name: quotation.customerName,
      fields: billingFields,
    },
    secondaryParty: {
      label: "SHIP TO",
      name: quotation.customerName,
      showNameHeader: true,
      addressLines: [],
      fields: [],
    },
    metaFields: [],
    headerMeta,
    columns: [
      { label: "#", align: "center" },
      { label: "Product" },
      { label: "SKU" },
      { label: "Qty", align: "right" },
      { label: "Unit" },
      { label: "Unit Price", align: "right" },
      { label: "Discount", align: "right" },
      { label: "Tax %", align: "right" },
      { label: "Total", align: "right" },
    ],
    rows: quotation.items.map((item, i) => [
      i + 1,
      item.productName,
      item.sku,
      item.quantity,
      item.unit,
      money(item.unitPrice),
      money(item.discountAmount),
      `${item.taxRate}%`,
      money(item.lineTotal),
    ]),
    summary: summaryRows,
    notes: notesBlock,
    showSignature: true,
  };

  return { data, quotationNumber: quotation.quotationNumber };
}

export async function generateQuotationPdf(
  id: string,
): Promise<{ buffer: Buffer; filename: string }> {
  const { data, quotationNumber } = await buildQuotationDocumentData(id);
  const html = renderDocumentHtml(data);
  const buffer = await renderHtmlToPdf(html);
  return { buffer, filename: `${quotationNumber}.pdf` };
}

export async function buildQuotationPrintHtml(id: string): Promise<string> {
  const { data } = await buildQuotationDocumentData(id);
  return renderDocumentHtml(data);
}

async function markSentOnDispatch(quotation: QuotationResponse): Promise<QuotationResponse> {
  if (quotation.status === "cancelled") {
    throw new BadRequestError("Cannot send a cancelled quotation.");
  }
  if (quotation.status !== "draft") return quotation;
  await repo.updateQuotation(quotation.id, { status: "sent" });
  return getQuotationService(quotation.id);
}

export async function markQuotationSent(id: string): Promise<QuotationResponse> {
  const quotation = await getQuotationService(id);
  return markSentOnDispatch(quotation);
}

export async function sendQuotationEmail(
  id: string,
  input: SendQuotationEmailInput,
): Promise<QuotationResponse> {
  const quotation = await getQuotationService(id);

  const to = input.to ?? quotation.customerEmail ?? undefined;
  if (!to) {
    throw new BadRequestError(
      'Customer has no email on file. Provide a "to" address to send this quotation.',
    );
  }

  const { buffer, filename } = await generateQuotationPdf(id);
  const subject = input.subject?.trim() || `Quotation ${quotation.quotationNumber}`;
  const body =
    input.message?.trim() || `Please find attached quotation ${quotation.quotationNumber}.`;

  await (
    await getEmailService()
  ).sendMail({
    to,
    subject,
    body,
    attachments: [{ filename, content: buffer, contentType: "application/pdf" }],
  });

  return markSentOnDispatch(quotation);
}

export async function sendQuotationWhatsApp(
  id: string,
  input: SendQuotationWhatsAppInput,
): Promise<QuotationResponse> {
  const quotation = await getQuotationService(id);

  const to = input.to ?? quotation.customerPhone ?? undefined;
  if (!to) {
    throw new BadRequestError(
      'Customer has no phone number on file. Provide a "to" number to send this quotation.',
    );
  }

  const session = await findWhatsAppSession();
  if (!session || session.status !== "connected") {
    throw new BadRequestError(
      "WhatsApp is not connected. Connect it from Settings → WhatsApp before sending.",
    );
  }

  const message =
    input.message?.trim() ||
    `Quotation ${quotation.quotationNumber} (total ${quotation.total.toFixed(2)}) has been sent to you. Please check your email for the PDF copy.`;

  const { buffer, filename } = await generateQuotationPdf(id);

  await evolutionApiService.sendDocumentMessage({
    instanceName: await whatsappInstanceName(),
    to,
    base64: buffer.toString("base64"),
    fileName: filename,
    caption: message,
  });

  return markSentOnDispatch(quotation);
}
