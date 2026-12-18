import { BadRequestError } from "@/core";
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
import { getSalesOrder } from "./sales-orders.service";
import type { SalesOrderResponse } from "./sales-orders.types";
import type {
  SendSalesOrderEmailInput,
  SendSalesOrderWhatsAppInput,
} from "./sales-orders.validator";

function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-US", {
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

  const billingAddressParts = [
    customer.billingAddress,
    [customer.billingCity, customer.billingState, customer.billingPostalCode]
      .filter(Boolean)
      .join(", "),
    customer.billingCountry,
  ].filter(Boolean);

  const billToFields: Array<{ label: string; value: string }> = [
    { label: "Name", value: customer.name || "-" },
    ...(customer.company ? [{ label: "Company", value: customer.company }] : []),
    { label: "Address", value: billingAddressParts.join(", ") || "-" },
    { label: "GSTIN", value: customer.taxId || "-" },
    { label: "Phone", value: customer.phone || "-" },
    { label: "Email", value: customer.email || "-" },
  ];

  const shippingAddressParts = [
    customer.shippingAddress,
    [customer.shippingCity, customer.shippingState, customer.shippingPostalCode]
      .filter(Boolean)
      .join(", "),
    customer.shippingCountry,
  ].filter(Boolean);

  const shipToFields: Array<{ label: string; value: string }> = [
    {
      label: "Address",
      value: shippingAddressParts.join(", ") || billingAddressParts.join(", ") || "-",
    },
    { label: "Phone", value: customer.phone || "-" },
  ];

  const headerMeta = [
    { label: "S.O. No.", value: order.soNumber },
    { label: "Order Date", value: formatDate(order.orderDate) },
    ...(order.expectedDeliveryDate
      ? [{ label: "Expected Delivery", value: formatDate(order.expectedDeliveryDate) }]
      : []),
    ...(order.customerReference ? [{ label: "Customer Ref", value: order.customerReference }] : []),
  ];

  const summary = [
    { label: "Subtotal", value: money(order.subtotal) },
    { label: "Discount", value: money(order.discountAmount) },
    { label: "Tax", value: money(order.taxAmount) },
    { label: "Grand Total", value: money(order.total), emphasize: true },
  ];

  const notesParts: string[] = [];
  if (order.notes) notesParts.push(order.notes);
  if (order.termsAndConditions) notesParts.push(`Terms & Conditions:\n${order.termsAndConditions}`);
  const notes = notesParts.length > 0 ? notesParts.join("\n\n") : null;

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
      showNameHeader: true,
      fields: billToFields,
    },
    secondaryParty: {
      label: "Ship To",
      name: customer.company || customer.name,
      showNameHeader: true,
      fields: shipToFields,
    },
    metaFields: [],
    headerMeta,
    columns: [
      { label: "#", align: "center" },
      { label: "Product" },
      { label: "SKU" },
      { label: "Description" },
      { label: "Qty", align: "right" },
      { label: "Unit Price", align: "right" },
      { label: "Discount", align: "right" },
      { label: "Tax %", align: "right" },
      { label: "Total", align: "right" },
    ],
    rows: order.items.map((item, i) => [
      i + 1,
      item.productName,
      item.unit,
      item.description || "-",
      Number(item.quantityOrdered),
      money(Number(item.unitPrice)),
      money(Number(item.discountAmount)),
      `${Number(item.taxRate)}%`,
      money(Number(item.lineTotal)),
    ]),
    summary,
    notes,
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
    `Sales order ${order.soNumber} (total ${Number(order.total).toFixed(2)}) has been sent. Please check your email for the PDF copy.`;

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
