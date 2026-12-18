import { and, eq, sql } from "drizzle-orm";
import { db, inventory, products, salesOrderItems, salesOrders } from "@wareflow/db";
import { BadRequestError, NotFoundError } from "@/core";
import { recordStockMovement } from "@/modules/stock-movements/inventory-movement.service";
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
import { getCustomerService } from "@/modules/customers/customers.service";
import { whatsappInstanceName, findWhatsAppSession } from "@/modules/whatsapp/whatsapp.repository";
import type { NewSalesOrderItem } from "@wareflow/db";
import type { SalesOrderResponse, SalesOrderItemResponse } from "./sales-orders.types";
import type {
  CreateSalesOrderInput,
  DeliverSalesOrderInput,
  ListSalesOrdersQuery,
  SalesOrderItemInput,
  SalesOrderStatus,
  SendSalesOrderEmailInput,
  SendSalesOrderWhatsAppInput,
  UpdateSalesOrderInput,
} from "./sales-orders.validator";
import * as repo from "./sales-orders.repository";
import type { SalesOrderItemWithProduct, SalesOrderWithNames } from "./sales-orders.repository";

// draft -> confirmed -> partially_delivered -> delivered. Any non-terminal -> cancelled.
const ALLOWED_TRANSITIONS: Record<SalesOrderStatus, SalesOrderStatus[]> = {
  draft: ["confirmed", "cancelled"],
  confirmed: ["partially_delivered", "delivered", "cancelled"],
  partially_delivered: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

interface ComputedItem {
  values: Omit<NewSalesOrderItem, "salesOrderId">;
  lineTotal: number;
}

interface ComputedTotals {
  items: ComputedItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
}

function computeItems(
  items: SalesOrderItemInput[],
  infoByProduct: Map<string, { unit: string; sellingPrice: number; isActive: boolean }>,
): ComputedTotals {
  const missing = items.map((i) => i.productId).filter((id) => !infoByProduct.has(id));
  if (missing.length > 0) {
    throw new BadRequestError(`Unknown product id(s): ${[...new Set(missing)].join(", ")}`);
  }

  const inactive = items.filter((i) => infoByProduct.get(i.productId)?.isActive === false);
  if (inactive.length > 0) {
    throw new BadRequestError(
      `Product(s) are inactive and cannot be added to a sales order: ${inactive.map((i) => i.productId).join(", ")}`,
    );
  }

  let subtotal = 0;
  let discountAmount = 0;
  let taxAmount = 0;

  const computed = items.map((item) => {
    const lineSubtotal = item.quantityOrdered * item.unitPrice;
    const taxable = lineSubtotal - item.discountAmount;
    const tax = (taxable * item.taxRate) / 100;
    const lineTotal = taxable + tax;

    subtotal += lineSubtotal;
    discountAmount += item.discountAmount;
    taxAmount += tax;

    const values: Omit<NewSalesOrderItem, "salesOrderId"> = {
      productId: item.productId,
      description: item.description ?? null,
      unit: infoByProduct.get(item.productId)?.unit ?? "",
      quantityOrdered: item.quantityOrdered,
      unitPrice: String(item.unitPrice),
      discountAmount: String(item.discountAmount),
      taxRate: String(item.taxRate),
      lineTotal: String(lineTotal),
    };

    return { values, lineTotal };
  });

  return { items: computed, subtotal, discountAmount, taxAmount };
}

function toItemResponse(row: SalesOrderItemWithProduct): SalesOrderItemResponse {
  return {
    id: row.id,
    productId: row.productId,
    productName: row.productName ?? "",
    description: row.description ?? null,
    unit: row.unit,
    quantityOrdered: row.quantityOrdered,
    quantityDelivered: row.quantityDelivered,
    unitPrice: Number(row.unitPrice),
    discountAmount: Number(row.discountAmount),
    taxRate: Number(row.taxRate),
    lineTotal: Number(row.lineTotal),
  };
}

function toResponse(
  row: SalesOrderWithNames,
  items: SalesOrderItemWithProduct[],
): SalesOrderResponse {
  return {
    id: row.id,
    soNumber: row.soNumber,
    status: row.status as SalesOrderStatus,
    customerId: row.customerId,
    customerName: row.customerName ?? "",
    customerEmail: row.customerEmail ?? null,
    customerPhone: row.customerPhone ?? null,
    customerCompany: row.customerCompany ?? null,
    warehouseId: row.warehouseId,
    warehouseName: row.warehouseName ?? "",
    salesPerson: row.salesPerson ?? null,
    orderDate: row.orderDate.toISOString(),
    expectedDeliveryDate: row.expectedDeliveryDate ? row.expectedDeliveryDate.toISOString() : null,
    customerReference: row.customerReference ?? null,
    internalReference: row.internalReference ?? null,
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

export async function listSalesOrders(
  query: ListSalesOrdersQuery,
): Promise<{ data: SalesOrderResponse[]; meta: PaginationMeta }> {
  const { rows, total } = await repo.listSalesOrders({
    page: query.page,
    limit: query.limit,
    search: query.search,
    status: query.status,
    customerId: query.customerId,
    warehouseId: query.warehouseId,
    salesPerson: query.salesPerson,
    dateFrom: query.dateFrom,
    dateTo: query.dateTo,
    sort: query.sort,
    order: query.order,
  });

  return {
    data: rows.map((r) => toResponse(r, [])),
    meta: buildPaginationMeta(total, query.page, query.limit),
  };
}

export async function getSalesOrder(id: string): Promise<SalesOrderResponse> {
  const row = await repo.findSalesOrderById(id);
  if (!row) throw new NotFoundError("Sales order", id);
  const items = await repo.findItemsForSalesOrder(id);
  return toResponse(row, items);
}

export async function getSalesOrderSummary() {
  return repo.getSalesOrderSummary();
}

export async function createSalesOrder(
  input: CreateSalesOrderInput,
  createdBy: string | undefined,
): Promise<SalesOrderResponse> {
  const infoByProduct = await repo.getProductUnitsAndPrices(input.items.map((i) => i.productId));
  const { items, subtotal, discountAmount, taxAmount } = computeItems(input.items, infoByProduct);
  const total = subtotal - discountAmount + taxAmount;

  const soNumber = await generateNextId("sales_orders");
  if (!soNumber) {
    throw new BadRequestError(
      'Sales order numbering is disabled. Enable it under Settings > ID Configuration for "sales_orders".',
    );
  }

  // NEVER update inventory or create stock movement records.
  const created = await repo.insertSalesOrderWithItems(
    {
      soNumber,
      customerId: input.customerId,
      warehouseId: input.warehouseId,
      salesPerson: input.salesPerson ?? null,
      status: "draft",
      orderDate: input.orderDate,
      expectedDeliveryDate: input.expectedDeliveryDate ?? null,
      customerReference: input.customerReference ?? null,
      internalReference: input.internalReference ?? null,
      notes: input.notes ?? null,
      termsAndConditions: input.termsAndConditions ?? null,
      subtotal: String(subtotal),
      discountAmount: String(discountAmount),
      taxAmount: String(taxAmount),
      total: String(total),
      createdBy: createdBy ?? null,
    },
    items.map((i) => i.values),
  );

  return getSalesOrder(created.id);
}

export async function updateSalesOrder(
  id: string,
  input: UpdateSalesOrderInput,
): Promise<SalesOrderResponse> {
  const existing = await repo.findSalesOrderById(id);
  if (!existing) throw new NotFoundError("Sales order", id);

  if (existing.status !== "draft") {
    throw new BadRequestError(
      `Sales order is "${existing.status}" and can no longer be edited. Only draft orders can be updated.`,
    );
  }

  const changes: Partial<Parameters<typeof repo.updateSalesOrder>[1]> = {};
  if (input.customerId !== undefined) changes.customerId = input.customerId;
  if (input.warehouseId !== undefined) changes.warehouseId = input.warehouseId;
  if (input.salesPerson !== undefined) changes.salesPerson = input.salesPerson ?? null;
  if (input.orderDate !== undefined) changes.orderDate = input.orderDate;
  if (input.expectedDeliveryDate !== undefined)
    changes.expectedDeliveryDate = input.expectedDeliveryDate ?? null;
  if (input.customerReference !== undefined)
    changes.customerReference = input.customerReference ?? null;
  if (input.internalReference !== undefined)
    changes.internalReference = input.internalReference ?? null;
  if (input.notes !== undefined) changes.notes = input.notes ?? null;
  if (input.termsAndConditions !== undefined)
    changes.termsAndConditions = input.termsAndConditions ?? null;

  if (input.items) {
    const infoByProduct = await repo.getProductUnitsAndPrices(input.items.map((i) => i.productId));
    const { items, subtotal, discountAmount, taxAmount } = computeItems(input.items, infoByProduct);
    const total = subtotal - discountAmount + taxAmount;

    changes.subtotal = String(subtotal);
    changes.discountAmount = String(discountAmount);
    changes.taxAmount = String(taxAmount);
    changes.total = String(total);

    await repo.updateSalesOrder(id, changes);
    await repo.replaceSalesOrderItems(
      id,
      items.map((i) => i.values),
    );
  } else {
    await repo.updateSalesOrder(id, changes);
  }

  return getSalesOrder(id);
}

export async function confirmSalesOrder(id: string): Promise<SalesOrderResponse> {
  const existing = await repo.findSalesOrderById(id);
  if (!existing) throw new NotFoundError("Sales order", id);

  const current = existing.status as SalesOrderStatus;
  const allowed = ALLOWED_TRANSITIONS[current] ?? [];
  if (!allowed.includes("confirmed")) {
    throw new BadRequestError(`Cannot confirm a sales order with status "${current}".`);
  }

  await repo.updateSalesOrder(id, { status: "confirmed" });
  return getSalesOrder(id);
}

/**
 * Ship goods against a confirmed order. Order lines, stock and the movement
 * ledger change in one transaction: a delivery either fully happens or not at all.
 */
export async function deliverSalesOrder(
  id: string,
  input: DeliverSalesOrderInput,
  userId: string | undefined,
): Promise<SalesOrderResponse> {
  await db.transaction(async (tx) => {
    // Row lock: two people clicking "Deliver" at once can't ship the same units twice.
    const [order] = await tx
      .select()
      .from(salesOrders)
      .where(and(eq(salesOrders.id, id), sql`${salesOrders.deletedAt} IS NULL`))
      .for("update");
    if (!order) throw new NotFoundError("Sales order", id);
    if (order.status !== "confirmed" && order.status !== "partially_delivered") {
      throw new BadRequestError(
        `Cannot deliver a sales order with status "${order.status}". Confirm it first.`,
      );
    }

    const lines = await tx
      .select({ item: salesOrderItems, productName: products.name })
      .from(salesOrderItems)
      .innerJoin(products, eq(salesOrderItems.productId, products.id))
      .where(eq(salesOrderItems.salesOrderId, id));
    const byId = new Map(lines.map((l) => [l.item.id, l]));

    const requested =
      input.items ??
      lines
        .map((l) => ({
          itemId: l.item.id,
          quantity: l.item.quantityOrdered - l.item.quantityDelivered,
        }))
        .filter((r) => r.quantity > 0);
    if (requested.length === 0) throw new BadRequestError("Nothing left to deliver on this order.");

    for (const { itemId, quantity } of requested) {
      const line = byId.get(itemId);
      if (!line) throw new BadRequestError(`Item ${itemId} is not on this sales order.`);
      const remaining = line.item.quantityOrdered - line.item.quantityDelivered;
      if (quantity > remaining) {
        throw new BadRequestError(
          `${line.productName}: only ${remaining} left to deliver, asked for ${quantity}.`,
        );
      }

      const [stock] = await tx
        .select({ quantity: inventory.quantity })
        .from(inventory)
        .where(
          and(
            eq(inventory.productId, line.item.productId),
            eq(inventory.warehouseId, order.warehouseId),
          ),
        )
        .for("update");
      const onHand = stock?.quantity ?? 0;
      if (onHand < quantity) {
        throw new BadRequestError(
          `${line.productName}: only ${onHand} in stock, cannot deliver ${quantity}.`,
        );
      }

      await tx
        .update(salesOrderItems)
        .set({
          quantityDelivered: sql`${salesOrderItems.quantityDelivered} + ${quantity}`,
          updatedAt: new Date(),
        })
        .where(eq(salesOrderItems.id, itemId));

      await recordStockMovement(
        {
          productId: line.item.productId,
          warehouseId: order.warehouseId,
          type: "sale",
          quantity: -quantity,
          referenceType: "sales_order",
          referenceId: order.id,
          referenceNumber: order.soNumber,
          createdBy: userId ?? null,
        },
        tx,
      );
      line.item.quantityDelivered += quantity;
    }

    const done = lines.every((l) => l.item.quantityDelivered >= l.item.quantityOrdered);
    await tx
      .update(salesOrders)
      .set({ status: done ? "delivered" : "partially_delivered", updatedAt: new Date() })
      .where(eq(salesOrders.id, id));
  });

  return getSalesOrder(id);
}

export async function cancelSalesOrder(id: string): Promise<SalesOrderResponse> {
  const existing = await repo.findSalesOrderById(id);
  if (!existing) throw new NotFoundError("Sales order", id);

  const current = existing.status as SalesOrderStatus;
  if (current === "delivered") {
    throw new BadRequestError("Cannot cancel a delivered sales order.");
  }
  if (current === "cancelled") {
    throw new BadRequestError("Sales order is already cancelled.");
  }

  await repo.updateSalesOrder(id, { status: "cancelled" });
  return getSalesOrder(id);
}

export async function deleteSalesOrder(id: string): Promise<void> {
  const existing = await repo.findSalesOrderById(id);
  if (!existing) throw new NotFoundError("Sales order", id);

  if (existing.status !== "draft") {
    throw new BadRequestError(
      `Only draft sales orders can be deleted (current status: "${existing.status}").`,
    );
  }

  await repo.softDeleteSalesOrder(id);
}

export async function duplicateSalesOrder(
  id: string,
  createdBy: string | undefined,
): Promise<SalesOrderResponse> {
  const original = await getSalesOrder(id);

  const soNumber = await generateNextId("sales_orders");
  if (!soNumber) {
    throw new BadRequestError(
      'Sales order numbering is disabled. Enable it under Settings > ID Configuration for "sales_orders".',
    );
  }

  const created = await repo.insertSalesOrderWithItems(
    {
      soNumber,
      customerId: original.customerId,
      warehouseId: original.warehouseId,
      salesPerson: original.salesPerson ?? null,
      status: "draft",
      orderDate: new Date(),
      expectedDeliveryDate: original.expectedDeliveryDate
        ? new Date(original.expectedDeliveryDate)
        : null,
      customerReference: original.customerReference ?? null,
      internalReference: original.internalReference ?? null,
      notes: original.notes ?? null,
      termsAndConditions: original.termsAndConditions ?? null,
      subtotal: String(original.subtotal),
      discountAmount: String(original.discountAmount),
      taxAmount: String(original.taxAmount),
      total: String(original.total),
      createdBy: createdBy ?? null,
    },
    original.items.map((item) => ({
      productId: item.productId,
      description: item.description ?? null,
      unit: item.unit,
      quantityOrdered: item.quantityOrdered,
      unitPrice: String(item.unitPrice),
      discountAmount: String(item.discountAmount),
      taxRate: String(item.taxRate),
      lineTotal: String(item.lineTotal),
    })),
  );

  return getSalesOrder(created.id);
}

function formatDate(iso: string | null): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

async function buildSalesOrderDocumentData(id: string): Promise<{
  data: DocumentTemplateData;
  soNumber: string;
}> {
  const [order, company, general] = await Promise.all([
    getSalesOrder(id),
    getCompanySettings(),
    getGeneralSettings(),
  ]);

  const customer = await getCustomerService(order.customerId);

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

  const customerAddressParts = [
    customer.billingAddress,
    customer.billingCity,
    [customer.billingState, customer.billingPostalCode].filter(Boolean).join(" "),
    customer.billingCountry,
  ].filter(Boolean);

  const partyFields: Array<{ label: string; value: string }> = [
    { label: "Customer Name", value: customer.name || "-" },
    { label: "Company", value: customer.company || "-" },
    { label: "Address", value: customerAddressParts.join(", ") || "-" },
    { label: "Tax ID", value: customer.taxId || "-" },
    { label: "Phone", value: customer.phone || "-" },
    { label: "Email", value: customer.email || "-" },
  ];

  const shipToFields: Array<{ label: string; value: string }> = [
    { label: "GSTIN", value: company.taxId || "-" },
    { label: "Contact", value: company.phone || "-" },
    { label: "Email", value: company.email || "-" },
  ];

  const headerMeta = [
    { label: "S.O. No.", value: order.soNumber },
    { label: "S.O. Date", value: formatDate(order.orderDate) },
    ...(order.expectedDeliveryDate
      ? [{ label: "Expected Delivery", value: formatDate(order.expectedDeliveryDate) }]
      : []),
    ...(order.salesPerson ? [{ label: "Sales Person", value: order.salesPerson }] : []),
    ...(order.customerReference
      ? [{ label: "Customer Ref.", value: order.customerReference }]
      : []),
  ];

  const summary = [
    { label: "Subtotal", value: money(order.subtotal) },
    { label: "Tax", value: money(order.taxAmount) },
    { label: "Discount", value: money(order.discountAmount) },
    { label: "Grand Total", value: money(order.total), emphasize: true },
  ];

  const data: DocumentTemplateData = {
    documentTypeLabel: "SALES ORDER",
    documentNumber: order.soNumber,
    company: {
      name: company.companyName || "Company",
      addressLines: companyAddressLines,
      logoUrl: logoDataUri,
    },
    party: {
      label: "Bill To",
      name: customer.name,
      fields: partyFields,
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
      { label: "Unit Price", align: "right" },
      { label: "Tax %", align: "right" },
      { label: "Discount", align: "right" },
      { label: "Total", align: "right" },
    ],
    rows: order.items.map((item, i) => [
      i + 1,
      item.productName,
      item.unit,
      item.quantityOrdered,
      money(item.unitPrice),
      `${item.taxRate}%`,
      money(item.discountAmount),
      money(item.lineTotal),
    ]),
    summary,
    notes: order.notes ?? null,
    showSignature: true,
  };

  return { data, soNumber: order.soNumber };
}

export async function generateSalesOrderPrintHtml(id: string): Promise<string> {
  const { data } = await buildSalesOrderDocumentData(id);
  return renderDocumentHtml(data);
}

export async function generateSalesOrderPdf(
  id: string,
): Promise<{ buffer: Buffer; filename: string }> {
  const { data, soNumber } = await buildSalesOrderDocumentData(id);
  const html = renderDocumentHtml(data);
  const buffer = await renderHtmlToPdf(html);
  return { buffer, filename: `${soNumber}.pdf` };
}

export async function sendSalesOrderEmail(
  id: string,
  input: SendSalesOrderEmailInput,
): Promise<SalesOrderResponse> {
  const order = await getSalesOrder(id);
  const customer = await getCustomerService(order.customerId);

  const to = input.to ?? customer.email ?? undefined;
  if (!to) {
    throw new BadRequestError(
      'Customer has no email on file. Provide a "to" address to send this sales order.',
    );
  }

  const { buffer, filename } = await generateSalesOrderPdf(id);
  const subject = input.subject?.trim() || `Sales Order ${order.soNumber}`;
  const body = input.message?.trim() || `Please find attached sales order ${order.soNumber}.`;

  await (
    await getEmailService()
  ).sendMail({
    to,
    subject,
    body,
    attachments: [{ filename, content: buffer, contentType: "application/pdf" }],
  });

  return order;
}

export async function sendSalesOrderWhatsApp(
  id: string,
  input: SendSalesOrderWhatsAppInput,
): Promise<SalesOrderResponse> {
  const order = await getSalesOrder(id);
  const customer = await getCustomerService(order.customerId);

  const to = input.to ?? customer.phone ?? undefined;
  if (!to) {
    throw new BadRequestError(
      'Customer has no phone number on file. Provide a "to" number to send this sales order.',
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
    `Sales order ${order.soNumber} (total ${order.total.toFixed(2)}) has been sent. Please check your email for the PDF copy.`;

  const { buffer, filename } = await generateSalesOrderPdf(id);

  await evolutionApiService.sendDocumentMessage({
    instanceName: await whatsappInstanceName(),
    to,
    base64: buffer.toString("base64"),
    fileName: filename,
    caption: message,
  });

  return order;
}
