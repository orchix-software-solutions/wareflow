import { BadRequestError, NotFoundError } from "@/core";
import { buildPaginationMeta, type PaginationMeta } from "@/types/common";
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
import { getSupplier } from "@/modules/suppliers/suppliers.service";
import { whatsappInstanceName, findWhatsAppSession } from "@/modules/whatsapp/whatsapp.repository";
import type { NewPurchaseOrderItem } from "@wareflow/db";
import type { PurchaseOrderResponse, PurchaseOrderItemResponse } from "./purchase-orders.types";
import type {
  CreatePurchaseOrderInput,
  ListPurchaseOrdersQuery,
  PurchaseOrderItemInput,
  PurchaseOrderStatus,
  SendPurchaseOrderEmailInput,
  SendPurchaseOrderWhatsAppInput,
  UpdatePurchaseOrderInput,
} from "./purchase-orders.validator";
import * as repo from "./purchase-orders.repository";
import type {
  PurchaseOrderItemWithProduct,
  PurchaseOrderWithNames,
} from "./purchase-orders.repository";

/**
 * Status workflow, enforced here rather than via a state-machine library:
 * draft -> sent -> partially_received -> received (fully received)
 * sent -> received directly is also allowed (order can be fully received in one shot).
 * Any non-terminal state -> cancelled. received/cancelled are terminal.
 */
const ALLOWED_TRANSITIONS: Record<PurchaseOrderStatus, PurchaseOrderStatus[]> = {
  draft: ["sent", "cancelled"],
  sent: ["partially_received", "received", "cancelled"],
  partially_received: ["received", "cancelled"],
  received: [],
  cancelled: [],
};

export function assertValidStatusTransition(
  current: PurchaseOrderStatus,
  next: PurchaseOrderStatus,
): void {
  if (current === next) return;
  const allowed = ALLOWED_TRANSITIONS[current] ?? [];
  if (!allowed.includes(next)) {
    throw new BadRequestError(`Cannot change purchase order status from "${current}" to "${next}"`);
  }
}

const TERMINAL_STATUSES: PurchaseOrderStatus[] = ["received", "cancelled"];

interface ComputedItem {
  values: Omit<NewPurchaseOrderItem, "purchaseOrderId">;
  lineTotal: number;
}

interface ComputedTotals {
  items: ComputedItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
}

/** Computes per-line totals and order-level subtotal/discount/tax server-side (never trust client totals). */
function computeItems(
  items: PurchaseOrderItemInput[],
  unitByProduct: Map<string, string>,
): ComputedTotals {
  const missing = items.map((i) => i.productId).filter((id) => !unitByProduct.has(id));
  if (missing.length > 0) {
    throw new BadRequestError(`Unknown product id(s): ${[...new Set(missing)].join(", ")}`);
  }

  let subtotal = 0;
  let discountAmount = 0;
  let taxAmount = 0;

  const computed = items.map((item) => {
    const lineSubtotal = item.quantityOrdered * item.unitCost;
    const taxable = lineSubtotal - item.discountAmount;
    const tax = (taxable * item.taxRate) / 100;
    const lineTotal = taxable + tax;

    subtotal += lineSubtotal;
    discountAmount += item.discountAmount;
    taxAmount += tax;

    const values: Omit<NewPurchaseOrderItem, "purchaseOrderId"> = {
      productId: item.productId,
      description: item.description ?? null,
      unit: unitByProduct.get(item.productId) ?? "",
      quantityOrdered: item.quantityOrdered,
      unitCost: String(item.unitCost),
      discountAmount: String(item.discountAmount),
      taxRate: String(item.taxRate),
      lineTotal: String(lineTotal),
    };

    return { values, lineTotal };
  });

  return { items: computed, subtotal, discountAmount, taxAmount };
}

function toItemResponse(row: PurchaseOrderItemWithProduct): PurchaseOrderItemResponse {
  return {
    id: row.id,
    productId: row.productId,
    productName: row.productName ?? "",
    description: row.description ?? null,
    unit: row.unit,
    quantityOrdered: row.quantityOrdered,
    quantityReceived: row.quantityReceived,
    unitCost: Number(row.unitCost),
    discountAmount: Number(row.discountAmount),
    taxRate: Number(row.taxRate),
    lineTotal: Number(row.lineTotal),
  };
}

function toResponse(
  row: PurchaseOrderWithNames,
  items: PurchaseOrderItemWithProduct[],
): PurchaseOrderResponse {
  return {
    id: row.id,
    poNumber: row.poNumber,
    status: row.status as PurchaseOrderStatus,

    supplierId: row.supplierId,
    supplierName: row.supplierName ?? "",
    supplierContactPerson: row.supplierContactPerson ?? null,

    warehouseId: row.warehouseId,
    warehouseName: row.warehouseName ?? "",

    orderDate: row.orderDate.toISOString(),
    expectedDate: row.expectedDate ? row.expectedDate.toISOString() : null,
    notes: row.notes ?? null,

    subtotal: Number(row.subtotal),
    discountAmount: Number(row.discountAmount),
    shippingAmount: Number(row.shippingAmount),
    taxAmount: Number(row.taxAmount),
    total: Number(row.total),

    items: items.map(toItemResponse),

    createdBy: row.createdBy ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listPurchaseOrders(
  query: ListPurchaseOrdersQuery,
): Promise<{ data: PurchaseOrderResponse[]; meta: PaginationMeta }> {
  const { rows, total } = await repo.listPurchaseOrders({
    page: query.page,
    limit: query.limit,
    search: query.search,
    status: query.status,
    supplierId: query.supplierId,
    warehouseId: query.warehouseId,
    dateFrom: query.dateFrom,
    dateTo: query.dateTo,
    sort: query.sort,
    order: query.order,
  });

  return {
    // List view omits line items (avoids an N+1 join); fetch GET /:id for the full detail.
    data: rows.map((r) => toResponse(r, [])),
    meta: buildPaginationMeta(total, query.page, query.limit),
  };
}

export async function getPurchaseOrder(id: string): Promise<PurchaseOrderResponse> {
  const row = await repo.findPurchaseOrderById(id);
  if (!row) throw new NotFoundError("Purchase order", id);
  const items = await repo.findItemsForPurchaseOrder(id);
  return toResponse(row, items);
}

export async function createPurchaseOrder(
  input: CreatePurchaseOrderInput,
  createdBy: string | undefined,
): Promise<PurchaseOrderResponse> {
  const unitByProduct = await repo.getProductUnits(input.items.map((i) => i.productId));
  const { items, subtotal, discountAmount, taxAmount } = computeItems(input.items, unitByProduct);
  const total = subtotal - discountAmount + taxAmount + input.shippingAmount;

  const poNumber = await generateNextId("purchase_orders");
  if (!poNumber) {
    throw new BadRequestError(
      'Purchase order numbering is disabled. Enable it under Settings > ID Configuration for "purchase_orders".',
    );
  }

  const created = await repo.insertPurchaseOrderWithItems(
    {
      poNumber,
      supplierId: input.supplierId,
      warehouseId: input.warehouseId,
      status: "draft",
      orderDate: input.orderDate,
      expectedDate: input.expectedDate ?? null,
      notes: input.notes ?? null,
      subtotal: String(subtotal),
      discountAmount: String(discountAmount),
      shippingAmount: String(input.shippingAmount),
      taxAmount: String(taxAmount),
      total: String(total),
      createdBy: createdBy ?? null,
    },
    items.map((i) => i.values),
  );

  return getPurchaseOrder(created.id);
}

export async function updatePurchaseOrder(
  id: string,
  input: UpdatePurchaseOrderInput,
): Promise<PurchaseOrderResponse> {
  const existing = await repo.findPurchaseOrderById(id);
  if (!existing) throw new NotFoundError("Purchase order", id);

  const currentStatus = existing.status as PurchaseOrderStatus;
  if (TERMINAL_STATUSES.includes(currentStatus)) {
    throw new BadRequestError(`Purchase order is "${currentStatus}" and can no longer be edited.`);
  }

  if (input.status) {
    assertValidStatusTransition(currentStatus, input.status);
  }

  const changes: Parameters<typeof repo.updatePurchaseOrder>[1] = {};
  if (input.supplierId !== undefined) changes.supplierId = input.supplierId;
  if (input.warehouseId !== undefined) changes.warehouseId = input.warehouseId;
  if (input.orderDate !== undefined) changes.orderDate = input.orderDate;
  if (input.expectedDate !== undefined) changes.expectedDate = input.expectedDate ?? null;
  if (input.notes !== undefined) changes.notes = input.notes ?? null;
  if (input.status !== undefined) changes.status = input.status;

  const shippingAmount = input.shippingAmount ?? Number(existing.shippingAmount);

  let itemValues: Omit<NewPurchaseOrderItem, "purchaseOrderId">[] | undefined;
  if (input.items) {
    const unitByProduct = await repo.getProductUnits(input.items.map((i) => i.productId));
    const { items, subtotal, discountAmount, taxAmount } = computeItems(input.items, unitByProduct);
    const total = subtotal - discountAmount + taxAmount + shippingAmount;

    itemValues = items.map((i) => i.values);
    changes.subtotal = String(subtotal);
    changes.discountAmount = String(discountAmount);
    changes.taxAmount = String(taxAmount);
    changes.shippingAmount = String(shippingAmount);
    changes.total = String(total);
  } else if (input.shippingAmount !== undefined) {
    // Shipping changed without touching items: re-derive the total from the existing subtotal/tax.
    const total =
      Number(existing.subtotal) -
      Number(existing.discountAmount) +
      Number(existing.taxAmount) +
      shippingAmount;
    changes.shippingAmount = String(shippingAmount);
    changes.total = String(total);
  }

  await repo.updatePurchaseOrder(id, changes, itemValues);
  return getPurchaseOrder(id);
}

export async function deletePurchaseOrder(id: string): Promise<void> {
  const existing = await repo.findPurchaseOrderById(id);
  if (!existing) throw new NotFoundError("Purchase order", id);

  const status = existing.status as PurchaseOrderStatus;
  if (status !== "draft" && status !== "cancelled") {
    throw new BadRequestError(
      `Only draft or cancelled purchase orders can be deleted (current status: "${status}").`,
    );
  }

  await repo.softDeletePurchaseOrder(id);
}

function formatDate(iso: string | null): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Builds the generic document data for a purchase order — the only place PO fields are mapped to the shared template shape. */
async function buildPurchaseOrderDocumentData(id: string): Promise<{
  data: DocumentTemplateData;
  poNumber: string;
}> {
  const [order, company, general] = await Promise.all([
    getPurchaseOrder(id),
    getCompanySettings(),
    getGeneralSettings(),
  ]);

  const supplier = await getSupplier(order.supplierId);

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

  const supplierAddressParts = [
    supplier.addressLine1,
    supplier.addressLine2,
    [supplier.city, supplier.state, supplier.postalCode].filter(Boolean).join(", "),
    supplier.country,
  ].filter(Boolean);

  const vendorFields: Array<{ label: string; value: string }> = [
    { label: "Supplier Name", value: supplier.name || "-" },
    { label: "Address", value: supplierAddressParts.join(", ") || "-" },
    { label: "GSTIN", value: supplier.taxId || "-" },
    { label: "Supplier Code", value: supplier.code || "-" },
    { label: "Contact Person", value: supplier.contactPerson || "-" },
    { label: "Contact", value: supplier.phone || "-" },
    { label: "Email", value: supplier.email || "-" },
  ];

  const shipToFields: Array<{ label: string; value: string }> = [
    { label: "GSTIN", value: company.taxId || "-" },
    { label: "Contact", value: company.phone || "-" },
    { label: "Email", value: company.email || "-" },
  ];

  const headerMeta = [
    { label: "P.O. No.", value: order.poNumber },
    { label: "P.O. Date", value: formatDate(order.orderDate) },
    ...(order.expectedDate ? [{ label: "Expected", value: formatDate(order.expectedDate) }] : []),
  ];

  const summary = [
    { label: "Subtotal", value: money(order.subtotal) },
    { label: "Tax", value: money(order.taxAmount) },
    { label: "Discount", value: money(order.discountAmount) },
    ...(order.shippingAmount > 0
      ? [{ label: "Shipping", value: money(order.shippingAmount) }]
      : []),
    { label: "Grand Total", value: money(order.total), emphasize: true },
  ];

  const data: DocumentTemplateData = {
    documentTypeLabel: "PURCHASE ORDER",
    documentNumber: order.poNumber,
    company: {
      name: company.companyName || "Company",
      addressLines: companyAddressLines,
      logoUrl: logoDataUri,
    },
    party: {
      label: "Vendor",
      name: supplier.name,
      fields: vendorFields,
    },
    secondaryParty: {
      label: "Ship To",
      name: company.companyName || "Company",
      showNameHeader: true,
      addressLines: companyAddressLines,
      fields: shipToFields,
    },
    metaFields: [],
    headerMeta,
    columns: [
      { label: "#", align: "center" },
      { label: "Product" },
      { label: "Unit" },
      { label: "Qty", align: "right" },
      { label: "Unit Cost", align: "right" },
      { label: "Tax %", align: "right" },
      { label: "Discount", align: "right" },
      { label: "Total", align: "right" },
    ],
    rows: order.items.map((item, i) => [
      i + 1,
      item.productName,
      item.unit,
      item.quantityOrdered,
      money(item.unitCost),
      `${item.taxRate}%`,
      money(item.discountAmount),
      money(item.lineTotal),
    ]),
    summary,
    notes: null,
    showSignature: true,
  };

  return { data, poNumber: order.poNumber };
}

export async function generatePurchaseOrderPrintHtml(id: string): Promise<string> {
  const { data } = await buildPurchaseOrderDocumentData(id);
  return renderDocumentHtml(data);
}

export async function generatePurchaseOrderPdf(
  id: string,
): Promise<{ buffer: Buffer; filename: string }> {
  const { data, poNumber } = await buildPurchaseOrderDocumentData(id);
  const html = renderDocumentHtml(data);
  const buffer = await renderHtmlToPdf(html);
  return { buffer, filename: `${poNumber}.pdf` };
}

/**
 * Advances a purchase order to "sent" the first time it's dispatched (from "draft"), reusing
 * the same transition guard as the regular update endpoint. If it's already sent or further
 * along the workflow (partially_received/received), re-sending doesn't revert status — it just
 * resends the document. Cancelled orders are void and can't be sent at all.
 */
async function markSentOnDispatch(order: PurchaseOrderResponse): Promise<PurchaseOrderResponse> {
  if (order.status === "cancelled") {
    throw new BadRequestError("Cannot send a cancelled purchase order.");
  }
  if (order.status !== "draft") {
    return order;
  }
  assertValidStatusTransition(order.status, "sent");
  await repo.updatePurchaseOrder(order.id, { status: "sent" });
  return getPurchaseOrder(order.id);
}

export async function sendPurchaseOrderEmail(
  id: string,
  input: SendPurchaseOrderEmailInput,
): Promise<PurchaseOrderResponse> {
  const order = await getPurchaseOrder(id);
  const supplier = await getSupplier(order.supplierId);

  const to = input.to ?? supplier.email ?? undefined;
  if (!to) {
    throw new BadRequestError(
      'Supplier has no email on file. Provide a "to" address to send this purchase order.',
    );
  }

  const { buffer, filename } = await generatePurchaseOrderPdf(id);
  const subject = input.subject?.trim() || `Purchase Order ${order.poNumber}`;
  const body = input.message?.trim() || `Please find attached purchase order ${order.poNumber}.`;

  await (
    await getEmailService()
  ).sendMail({
    to,
    subject,
    body,
    attachments: [{ filename, content: buffer, contentType: "application/pdf" }],
  });

  return markSentOnDispatch(order);
}

export async function sendPurchaseOrderWhatsApp(
  id: string,
  input: SendPurchaseOrderWhatsAppInput,
): Promise<PurchaseOrderResponse> {
  const order = await getPurchaseOrder(id);
  const supplier = await getSupplier(order.supplierId);

  const to = input.to ?? supplier.phone ?? undefined;
  if (!to) {
    throw new BadRequestError(
      'Supplier has no phone number on file. Provide a "to" number to send this purchase order.',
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
    `Purchase order ${order.poNumber} (total ${order.total.toFixed(2)}) has been sent. Please check your email for the PDF copy.`;

  const { buffer, filename } = await generatePurchaseOrderPdf(id);

  await evolutionApiService.sendDocumentMessage({
    instanceName: await whatsappInstanceName(),
    to,
    base64: buffer.toString("base64"),
    fileName: filename,
    caption: message,
  });

  return markSentOnDispatch(order);
}
