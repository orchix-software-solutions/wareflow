import { BadRequestError, NotFoundError, UnprocessableError } from "@/core";
import { generateNextId } from "@/modules/id-configurations/id-configurations.service";
import { getCompanySettings } from "@/modules/company/company.service";
import {
  renderDocumentHtml,
  renderHtmlToPdf,
  fetchImageAsDataUri,
  type DocumentTemplateData,
} from "@/infra";
import { recordStockMovement } from "@/modules/stock-movements/inventory-movement.service";
import { db, purchaseOrders, purchaseOrderItems } from "@wareflow/db";
import { eq, sql } from "drizzle-orm";
import type { GoodsReceiptResponse, PaginatedGoodsReceipts } from "./goods-received.types";
import type {
  CreateGoodsReceiptPayload,
  ListGoodsReceiptsParams,
  UpdateGoodsReceiptPayload,
} from "./goods-received.validator";
import * as repo from "./goods-received.repository";

// ─── helpers ─────────────────────────────────────────────────────────────────

function formatDate(value: string | null | undefined): string {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

async function getOrThrow(id: string): Promise<GoodsReceiptResponse> {
  const gr = await repo.getGoodsReceipt(id);
  if (!gr) throw new NotFoundError("Goods receipt", id);
  return gr;
}

// ─── service functions ────────────────────────────────────────────────────────

export async function listGoodsReceiptsService(
  params: ListGoodsReceiptsParams,
): Promise<PaginatedGoodsReceipts> {
  return repo.listGoodsReceipts(params);
}

export async function getGoodsReceiptService(id: string): Promise<GoodsReceiptResponse> {
  return getOrThrow(id);
}

export async function createGoodsReceiptService(
  payload: CreateGoodsReceiptPayload,
  userId: string,
): Promise<GoodsReceiptResponse> {
  const grNumber = await generateNextId("goods_received");
  if (!grNumber) {
    throw new BadRequestError(
      'Goods receipt numbering is disabled. Enable it under Settings > ID Configuration for "goods_received".',
    );
  }

  const [po] = await db
    .select({ status: purchaseOrders.status })
    .from(purchaseOrders)
    .where(eq(purchaseOrders.id, payload.purchaseOrderId));

  if (!po) throw new NotFoundError("Purchase order", payload.purchaseOrderId);
  if (po.status === "cancelled" || po.status === "received") {
    throw new BadRequestError(
      `Cannot create a goods receipt against a purchase order with status "${po.status}".`,
    );
  }

  return repo.createGoodsReceiptRecord({
    grNumber,
    purchaseOrderId: payload.purchaseOrderId,
    warehouseId: payload.warehouseId,
    receivedDate: payload.receivedDate,
    notes: payload.notes ?? null,
    status: "draft",
    createdBy: userId,
    items: payload.items,
  });
}

export async function updateGoodsReceiptService(
  id: string,
  payload: UpdateGoodsReceiptPayload,
): Promise<GoodsReceiptResponse> {
  const gr = await getOrThrow(id);
  if (gr.status !== "draft") {
    throw new BadRequestError(
      `Only draft goods receipts can be edited (current status: "${gr.status}").`,
    );
  }
  const updated = await repo.updateGoodsReceiptRecord(id, payload);
  if (!updated) throw new NotFoundError("Goods receipt", id);
  return updated;
}

export async function confirmGoodsReceiptService(
  id: string,
  userId: string | null,
  overrideQcFlags = false,
): Promise<GoodsReceiptResponse> {
  const gr = await getOrThrow(id);
  if (gr.status !== "draft") {
    throw new BadRequestError(
      `Only draft goods receipts can be confirmed (current status: "${gr.status}").`,
    );
  }

  if (!overrideQcFlags) {
    // Block confirmation when an Actual reading was entered that does not match the
    // product's expected specification value and QC has not explicitly acknowledged it.
    const failed = gr.items.flatMap((item) =>
      (item.qcData ?? [])
        .filter((qc) => qc.actual.trim() !== "" && !qc.matched && !qc.acknowledged)
        .map(
          (qc) =>
            `${item.productName} · ${qc.fieldName} (expected ${qc.expected}, got ${qc.actual})`,
        ),
    );
    if (failed.length > 0) {
      throw new UnprocessableError(
        `Quality check failed — unacknowledged variances: ${failed.join(", ")}. Acknowledge each reading or override to confirm.`,
      );
    }
  }

  await db.transaction(async (tx) => {
    // a. mark GR confirmed
    await repo.confirmGoodsReceiptRecord(id, tx);

    // b. update PO item quantityReceived + apply inventory delta + write movement ledger
    for (const item of gr.items) {
      await tx
        .update(purchaseOrderItems)
        .set({
          quantityReceived: sql`quantity_received + ${item.quantityReceived}`,
          updatedAt: new Date(),
        })
        .where(eq(purchaseOrderItems.id, item.purchaseOrderItemId));

      await recordStockMovement(
        {
          productId: item.productId,
          warehouseId: gr.warehouseId,
          type: "purchase_receipt",
          quantity: item.quantityReceived,
          referenceType: "goods_received",
          referenceId: gr.id,
          referenceNumber: gr.grNumber,
          note: gr.notes ?? null,
          createdBy: userId,
        },
        tx,
      );
    }

    // c. determine new PO status
    const allPoItems = await tx
      .select({
        quantityOrdered: purchaseOrderItems.quantityOrdered,
        quantityReceived: purchaseOrderItems.quantityReceived,
      })
      .from(purchaseOrderItems)
      .where(eq(purchaseOrderItems.purchaseOrderId, gr.purchaseOrderId));

    const fullyReceived = allPoItems.every((i) => i.quantityReceived >= i.quantityOrdered);

    await tx
      .update(purchaseOrders)
      .set({ status: fullyReceived ? "received" : "partially_received", updatedAt: new Date() })
      .where(eq(purchaseOrders.id, gr.purchaseOrderId));
  });

  return getOrThrow(id);
}

export async function deleteGoodsReceiptService(id: string): Promise<void> {
  const gr = await getOrThrow(id);
  if (gr.status !== "draft") {
    throw new BadRequestError(
      `Only draft goods receipts can be deleted (current status: "${gr.status}").`,
    );
  }
  await repo.deleteGoodsReceiptRecord(id);
}

// ─── document / PDF ───────────────────────────────────────────────────────────

export async function buildGoodsReceiptDocumentHtml(id: string): Promise<string> {
  const [gr, company] = await Promise.all([getOrThrow(id), getCompanySettings()]);

  const logoDataUri = company.logoUrl ? await fetchImageAsDataUri(company.logoUrl) : null;

  const companyAddressLines = [
    company.addressLine1,
    company.addressLine2,
    [company.city, company.state, company.postalCode].filter(Boolean).join(", "),
    company.country,
  ].filter((line): line is string => Boolean(line));

  // Quality Control report: expected (product's stored spec value) vs the actual measured
  // reading captured at receipt, one row per spec field across all items.
  const qcRows: (string | number)[][] = gr.items.flatMap((item) =>
    (item.qcData ?? []).map((q) => [
      item.productName,
      q.fieldName,
      q.expected || "-",
      q.actual.trim() === "" ? "-" : q.actual,
      q.actual.trim() === ""
        ? "Not measured"
        : q.matched
          ? "Match"
          : q.acknowledged
            ? "Accepted (variance)"
            : "Mismatch",
    ]),
  );

  const data: DocumentTemplateData = {
    documentTypeLabel: "GOODS RECEIPT",
    documentNumber: gr.grNumber,
    company: {
      name: company.companyName || "Company",
      addressLines: companyAddressLines,
      logoUrl: logoDataUri,
    },
    party: {
      label: "Supplier",
      name: gr.supplierName,
      fields: [
        { label: "Supplier Name", value: gr.supplierName || "-" },
        { label: "PO Number", value: gr.poNumber || "-" },
      ],
    },
    secondaryParty: {
      label: "Received At",
      name: gr.warehouseName,
      fields: [{ label: "Warehouse", value: gr.warehouseName || "-" }],
    },
    metaFields: [],
    headerMeta: [
      { label: "GR No.", value: gr.grNumber },
      { label: "Received Date", value: formatDate(gr.receivedDate) },
      { label: "PO No.", value: gr.poNumber || "-" },
    ],
    columns: [
      { label: "#", align: "center" },
      { label: "Product" },
      { label: "Unit" },
      { label: "Qty Ordered", align: "right" },
      { label: "Qty Received", align: "right" },
      { label: "Notes" },
    ],
    rows: gr.items.map((item, i) => [
      i + 1,
      item.productName,
      item.unit,
      item.quantityOrdered,
      item.quantityReceived,
      item.notes || "-",
    ]),
    extraTables:
      qcRows.length > 0
        ? [
            {
              title: "Quality Control Report",
              columns: [
                { label: "Product" },
                { label: "Specification" },
                { label: "Expected" },
                { label: "Actual" },
                { label: "Status" },
              ],
              rows: qcRows,
            },
          ]
        : undefined,
    summary: [],
    notes: gr.notes ?? null,
    showSignature: true,
  };

  return renderDocumentHtml(data);
}

export async function getGoodsReceiptPdfService(id: string): Promise<Buffer> {
  const html = await buildGoodsReceiptDocumentHtml(id);
  return renderHtmlToPdf(html);
}
