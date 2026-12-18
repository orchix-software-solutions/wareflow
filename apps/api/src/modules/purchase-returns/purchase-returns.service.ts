import { BadRequestError, ConflictError, NotFoundError } from "@/core";
import { buildPaginationMeta, type PaginationMeta } from "@/types/common";
import { generateNextId } from "@/modules/id-configurations/id-configurations.service";
import {
  renderDocumentHtml,
  renderHtmlToPdf,
  fetchImageAsDataUri,
  formatMoney,
  uploadFile,
  type DocumentTemplateData,
} from "@/infra";
import { getCompanySettings } from "@/modules/company/company.service";
import { getGeneralSettings } from "@/modules/general/general.service";
import { getSupplier } from "@/modules/suppliers/suppliers.service";
import type { NewPurchaseReturnItem } from "@wareflow/db";
import type {
  PurchaseReturnResponse,
  PurchaseReturnItemResponse,
  PurchaseReturnSummary,
} from "./purchase-returns.types";
import type {
  CreatePurchaseReturnInput,
  ListPurchaseReturnsQuery,
  PurchaseReturnItemInput,
  PurchaseReturnStatus,
  UpdatePurchaseReturnInput,
} from "./purchase-returns.validator";
import * as repo from "./purchase-returns.repository";
import type {
  PurchaseReturnItemWithProduct,
  PurchaseReturnWithNames,
} from "./purchase-returns.repository";
import { recordStockMovement } from "@/modules/stock-movements/inventory-movement.service";

function assertHasItems(items: unknown[]): void {
  if (items.length === 0) {
    throw new BadRequestError("A purchase return must have at least one line item.");
  }
}

interface ComputedItem {
  values: Omit<NewPurchaseReturnItem, "purchaseReturnId">;
  lineTotal: number;
}

/**
 * Computes per-line totals and snapshots `quantityReceived`. For lines tied to a PO item,
 * re-checks the live returnable quantity against the DB on every call (create, update, and
 * complete all funnel through here) rather than trusting any client-sent or previously stored
 * value — this is what prevents over-returning stock that was never received.
 */
async function computeItems(
  items: PurchaseReturnItemInput[],
  options?: { excludePurchaseReturnId?: string },
): Promise<{ items: ComputedItem[]; subtotal: number }> {
  let subtotal = 0;
  const computed: ComputedItem[] = [];

  for (const item of items) {
    let quantityReceived = 0;

    if (item.purchaseOrderItemId) {
      const { totalReceived, remaining } = await repo.getReturnableQuantity(
        item.purchaseOrderItemId,
        options?.excludePurchaseReturnId,
      );
      quantityReceived = totalReceived;
      if (item.returnQuantity > remaining) {
        throw new BadRequestError(
          `Return quantity (${item.returnQuantity}) exceeds the remaining returnable quantity (${remaining}) for one of the line items.`,
        );
      }
    }

    const lineTotal = item.unitCost * item.returnQuantity;
    subtotal += lineTotal;

    computed.push({
      values: {
        productId: item.productId,
        purchaseOrderItemId: item.purchaseOrderItemId ?? null,
        goodsReceiptItemId: item.goodsReceiptItemId ?? null,
        unit: item.unit,
        quantityReceived,
        returnQuantity: item.returnQuantity,
        unitCost: String(item.unitCost),
        lineTotal: String(lineTotal),
      },
      lineTotal,
    });
  }

  return { items: computed, subtotal };
}

function toItemResponse(row: PurchaseReturnItemWithProduct): PurchaseReturnItemResponse {
  return {
    id: row.id,
    productId: row.productId,
    productName: row.productName ?? "",
    purchaseOrderItemId: row.purchaseOrderItemId ?? null,
    goodsReceiptItemId: row.goodsReceiptItemId ?? null,
    unit: row.unit,
    quantityReceived: row.quantityReceived,
    returnQuantity: row.returnQuantity,
    unitCost: Number(row.unitCost),
    lineTotal: Number(row.lineTotal),
  };
}

function toResponse(
  row: PurchaseReturnWithNames,
  items: PurchaseReturnItemWithProduct[],
): PurchaseReturnResponse {
  return {
    id: row.id,
    returnNumber: row.returnNumber,
    status: row.status as PurchaseReturnStatus,

    supplierId: row.supplierId,
    supplierName: row.supplierName ?? "",

    warehouseId: row.warehouseId,
    warehouseName: row.warehouseName ?? "",

    purchaseOrderId: row.purchaseOrderId ?? null,
    poNumber: row.poNumber ?? null,
    goodsReceiptId: row.goodsReceiptId ?? null,
    grNumber: row.grNumber ?? null,

    returnDate: row.returnDate,
    reason: row.reason ?? null,
    notes: row.notes ?? null,
    attachmentUrl: row.attachmentUrl ?? null,

    subtotal: Number(row.subtotal),
    total: Number(row.total),

    itemCount: row.itemCount,
    items: items.map(toItemResponse),

    createdBy: row.createdBy ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listPurchaseReturns(query: ListPurchaseReturnsQuery): Promise<{
  data: PurchaseReturnResponse[];
  meta: PaginationMeta;
  summary: PurchaseReturnSummary;
}> {
  const { rows, total, summary } = await repo.listPurchaseReturns({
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
    summary,
  };
}

export async function getPurchaseReturn(id: string): Promise<PurchaseReturnResponse> {
  const row = await repo.findPurchaseReturnById(id);
  if (!row) throw new NotFoundError("Purchase return", id);
  const items = await repo.findItemsForPurchaseReturn(id);
  return toResponse(row, items);
}

export async function createPurchaseReturn(
  input: CreatePurchaseReturnInput,
  createdBy: string | undefined,
): Promise<PurchaseReturnResponse> {
  assertHasItems(input.items);
  const { items, subtotal } = await computeItems(input.items);

  const returnNumber = await generateNextId("purchase_returns");
  if (!returnNumber) {
    throw new BadRequestError(
      'Purchase return numbering is disabled. Enable it under Settings > ID Configuration for "purchase_returns".',
    );
  }

  const created = await repo.insertPurchaseReturnWithItems(
    {
      returnNumber,
      supplierId: input.supplierId,
      warehouseId: input.warehouseId,
      purchaseOrderId: input.purchaseOrderId ?? null,
      goodsReceiptId: input.goodsReceiptId ?? null,
      returnDate: input.returnDate,
      status: "draft",
      reason: input.reason ?? null,
      notes: input.notes ?? null,
      subtotal: String(subtotal),
      total: String(subtotal),
      createdBy: createdBy ?? null,
    },
    items.map((i) => i.values),
  );

  return getPurchaseReturn(created.id);
}

export async function updatePurchaseReturn(
  id: string,
  input: UpdatePurchaseReturnInput,
): Promise<PurchaseReturnResponse> {
  const existing = await repo.findPurchaseReturnById(id);
  if (!existing) throw new NotFoundError("Purchase return", id);

  if ((existing.status as PurchaseReturnStatus) !== "draft") {
    throw new ConflictError("Only draft returns can be edited.");
  }

  assertHasItems(input.items);
  const { items, subtotal } = await computeItems(input.items, { excludePurchaseReturnId: id });

  await repo.updatePurchaseReturn(
    id,
    {
      supplierId: input.supplierId,
      warehouseId: input.warehouseId,
      purchaseOrderId: input.purchaseOrderId ?? null,
      goodsReceiptId: input.goodsReceiptId ?? null,
      returnDate: input.returnDate,
      reason: input.reason ?? null,
      notes: input.notes ?? null,
      subtotal: String(subtotal),
      total: String(subtotal),
    },
    items.map((i) => i.values),
  );

  return getPurchaseReturn(id);
}

export async function deletePurchaseReturn(id: string): Promise<void> {
  const existing = await repo.findPurchaseReturnById(id);
  if (!existing) throw new NotFoundError("Purchase return", id);

  if ((existing.status as PurchaseReturnStatus) !== "draft") {
    throw new ConflictError("Only draft returns can be deleted.");
  }

  await repo.deletePurchaseReturn(id);
}

export async function completePurchaseReturn(
  id: string,
  userId?: string,
): Promise<PurchaseReturnResponse> {
  const existing = await repo.findPurchaseReturnById(id);
  if (!existing) throw new NotFoundError("Purchase return", id);

  const status = existing.status as PurchaseReturnStatus;
  if (status !== "draft") {
    throw new ConflictError(`Only draft returns can be completed (current status: "${status}").`);
  }

  const items = await repo.findItemsForPurchaseReturn(id);
  assertHasItems(items);

  // Re-validate against a FRESH returnable-quantity read — another return may have
  // consumed the remaining quantity since this draft was created.
  for (const item of items) {
    if (!item.purchaseOrderItemId) continue;
    const { remaining } = await repo.getReturnableQuantity(item.purchaseOrderItemId, id);
    if (item.returnQuantity > remaining) {
      throw new BadRequestError(
        `Return quantity (${item.returnQuantity}) for "${item.productName ?? item.productId}" exceeds the remaining returnable quantity (${remaining}). Another return may have consumed it since this draft was created.`,
      );
    }
  }

  // ponytail: sequential calls to recordStockMovement aren't atomic across the whole return —
  // a mid-loop failure leaves earlier lines' inventory already reduced while status stays
  // "draft". Upgrade path: give recordStockMovement an optional external-tx parameter so all
  // lines + the status flip commit together (needs a change to the stock-movements module,
  // out of scope here since it's in-progress/owned elsewhere).
  for (const item of items) {
    if (!item.productId) continue;
    await recordStockMovement({
      productId: item.productId,
      warehouseId: existing.warehouseId,
      type: "purchase_return",
      quantity: -item.returnQuantity,
      referenceType: "purchase_return",
      referenceId: id,
      referenceNumber: existing.returnNumber,
      note: existing.reason ? `Purchase return: ${existing.reason}` : "Purchase return",
      createdBy: userId ?? null,
    });
  }

  await repo.updatePurchaseReturnStatus(id, "completed");

  return getPurchaseReturn(id);
}

export async function cancelPurchaseReturn(id: string): Promise<PurchaseReturnResponse> {
  const existing = await repo.findPurchaseReturnById(id);
  if (!existing) throw new NotFoundError("Purchase return", id);

  if ((existing.status as PurchaseReturnStatus) === "cancelled") {
    throw new ConflictError("Purchase return is already cancelled.");
  }

  // No inventory reversal here, by design: cancelling a completed return only stops it
  // from counting toward future getReturnableQuantity() checks — it does NOT undo the
  // stock movements stage 2 will create on completion. Reversing a completed return's
  // inventory effect is an explicit unimplemented edge case, not an oversight.
  await repo.updatePurchaseReturnStatus(id, "cancelled");

  return getPurchaseReturn(id);
}

export async function getReturnableQuantity(
  purchaseOrderItemId: string,
): Promise<{ totalReceived: number; totalReturned: number; remaining: number }> {
  return repo.getReturnableQuantity(purchaseOrderItemId);
}

export async function uploadPurchaseReturnAttachment(
  id: string,
  file: { buffer: Buffer; mimetype: string; filename: string },
): Promise<PurchaseReturnResponse> {
  const existing = await repo.findPurchaseReturnById(id);
  if (!existing) throw new NotFoundError("Purchase return", id);

  const objectKey = `purchase-returns/${id}/${Date.now()}-${file.filename}`;
  const uploaded = await uploadFile({ buffer: file.buffer, objectKey, mimeType: file.mimetype });

  await repo.updatePurchaseReturn(id, { attachmentUrl: uploaded.url });
  return getPurchaseReturn(id);
}

function formatDate(value: string | null): string {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Builds the generic document data for a purchase return — the only place PR fields are mapped to the shared template shape. */
async function buildPurchaseReturnDocumentData(id: string): Promise<{
  data: DocumentTemplateData;
  returnNumber: string;
}> {
  const [ret, company, general] = await Promise.all([
    getPurchaseReturn(id),
    getCompanySettings(),
    getGeneralSettings(),
  ]);

  const supplier = await getSupplier(ret.supplierId);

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

  const shipFromFields: Array<{ label: string; value: string }> = [
    { label: "GSTIN", value: company.taxId || "-" },
    { label: "Contact", value: company.phone || "-" },
    { label: "Email", value: company.email || "-" },
  ];

  const headerMeta = [
    { label: "Return No.", value: ret.returnNumber },
    { label: "Return Date", value: formatDate(ret.returnDate) },
    ...(ret.poNumber ? [{ label: "P.O. No.", value: ret.poNumber }] : []),
  ];

  const summary = [
    { label: "Subtotal", value: money(ret.subtotal) },
    { label: "Grand Total", value: money(ret.total), emphasize: true },
  ];

  const data: DocumentTemplateData = {
    documentTypeLabel: "PURCHASE RETURN",
    documentNumber: ret.returnNumber,
    status: ret.status,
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
      label: "Ship From",
      name: company.companyName || "Company",
      showNameHeader: true,
      addressLines: companyAddressLines,
      fields: shipFromFields,
    },
    metaFields: ret.reason ? [{ label: "Reason", value: ret.reason }] : [],
    headerMeta,
    columns: [
      { label: "#", align: "center" },
      { label: "Product" },
      { label: "Unit" },
      { label: "Qty Returned", align: "right" },
      { label: "Unit Cost", align: "right" },
      { label: "Total", align: "right" },
    ],
    rows: ret.items.map((item, i) => [
      i + 1,
      item.productName,
      item.unit,
      item.returnQuantity,
      money(item.unitCost),
      money(item.lineTotal),
    ]),
    summary,
    notes: ret.notes,
    showSignature: true,
  };

  return { data, returnNumber: ret.returnNumber };
}

export async function generatePurchaseReturnPrintHtml(id: string): Promise<string> {
  const { data } = await buildPurchaseReturnDocumentData(id);
  return renderDocumentHtml(data);
}

export async function generatePurchaseReturnPdf(
  id: string,
): Promise<{ buffer: Buffer; filename: string }> {
  const { data, returnNumber } = await buildPurchaseReturnDocumentData(id);
  const html = renderDocumentHtml(data);
  const buffer = await renderHtmlToPdf(html);
  return { buffer, filename: `${returnNumber}.pdf` };
}
