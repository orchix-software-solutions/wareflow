/**
 * Demo data for local/dev use: customers, quotations and sales orders.
 *
 * Deliberately NOT wired into runSeedManager — this is sample data you ask for,
 * not startup data. Run it with: bun run seed:demo (from apps/api).
 *
 * Line items reuse whatever products and warehouse already exist in the DB;
 * prices/quantities come from the demo data below, not from the product record.
 */
import { ilike, inArray, eq, sql } from "drizzle-orm";
import {
  db,
  customers,
  products,
  productTypes,
  quotations,
  salesOrders,
  units,
  warehouses,
  users,
} from "@wareflow/db";
import { createProduct } from "@/modules/products/products.service";
import { createCustomerService } from "@/modules/customers/customers.service";
import { createQuotationService } from "@/modules/quotations/quotations.service";
import { updateQuotation } from "@/modules/quotations/quotations.repository";
import { createSalesOrder, confirmSalesOrder } from "@/modules/sales-orders/sales-orders.service";

const DEMO_CODE_PREFIX = "DEMO-";
const DEMO_SKU_PREFIX = "DEMO-";

/** Products the demo documents are built from — a small packaging-industry catalog. */
const DEMO_PRODUCTS = [
  {
    sku: `${DEMO_SKU_PREFIX}RM-KRAFT-120`,
    name: "Kraft Paper 120 GSM",
    unit: "Kilogram",
    itemCategory: "raw_material" as const,
    costPrice: 42,
    sellingPrice: 48.5,
    openingStock: 1200,
    reorderLevel: 400,
  },
  {
    sku: `${DEMO_SKU_PREFIX}RM-INK-CYAN`,
    name: "Flexo Printing Ink — Cyan",
    unit: "Liter",
    itemCategory: "raw_material" as const,
    costPrice: 265,
    sellingPrice: 310,
    openingStock: 180,
    reorderLevel: 60,
  },
  {
    sku: `${DEMO_SKU_PREFIX}FG-CTN-5PLY`,
    name: "5-Ply Corrugated Carton",
    unit: "Piece",
    itemCategory: "finished_good" as const,
    costPrice: 17.4,
    sellingPrice: 22.75,
    openingStock: 3400,
    reorderLevel: 1000,
  },
  {
    sku: `${DEMO_SKU_PREFIX}FG-BOX-MAILER`,
    name: "Mailer Box — Small",
    unit: "Piece",
    itemCategory: "finished_good" as const,
    costPrice: 72,
    sellingPrice: 95,
    openingStock: 240,
    reorderLevel: 500,
  },
  {
    sku: `${DEMO_SKU_PREFIX}CON-TAPE-48`,
    name: "BOPP Packing Tape 48mm",
    unit: "Roll",
    itemCategory: "consumable" as const,
    costPrice: 38,
    sellingPrice: 51,
    openingStock: 60,
    reorderLevel: 200,
  },
];

const DEMO_CUSTOMERS = [
  {
    code: `${DEMO_CODE_PREFIX}C01`,
    name: "Rahul Mehta",
    company: "Shree Ganesh Packaging Pvt Ltd",
    email: "rahul@shreeganeshpack.example.com",
    phone: "+91 98200 11223",
    billingAddress: "Plot 42, MIDC Industrial Area, Andheri East",
    billingCity: "Mumbai",
    billingState: "Maharashtra",
    billingPostalCode: "400093",
    taxId: "27AABCS1429B1ZQ",
  },
  {
    code: `${DEMO_CODE_PREFIX}C02`,
    name: "Priya Nair",
    company: "Nova Print & Pack",
    email: "priya@novaprintpack.example.com",
    phone: "+91 99401 55667",
    billingAddress: "18/3 Anna Salai, Guindy",
    billingCity: "Chennai",
    billingState: "Tamil Nadu",
    billingPostalCode: "600032",
    taxId: "33AACCN8821K1Z5",
  },
  {
    code: `${DEMO_CODE_PREFIX}C03`,
    name: "Aditya Sharma",
    company: "Aditya Carton Works",
    email: "accounts@adityacarton.example.com",
    phone: "+91 98110 44556",
    billingAddress: "C-7, Okhla Phase II",
    billingCity: "New Delhi",
    billingState: "Delhi",
    billingPostalCode: "110020",
    taxId: "07AAFCA3391M1ZT",
  },
  {
    code: `${DEMO_CODE_PREFIX}C04`,
    name: "Fatima Sheikh",
    company: "Meridian Retail Supplies",
    email: "fatima@meridianretail.example.com",
    phone: "+91 97390 78899",
    billingAddress: "204, Brigade Towers, Residency Road",
    billingCity: "Bengaluru",
    billingState: "Karnataka",
    billingPostalCode: "560025",
    taxId: "29AAECM7712P1ZH",
  },
  {
    code: `${DEMO_CODE_PREFIX}C05`,
    name: "Harpreet Singh",
    company: "Kisan Agro Foods",
    email: "harpreet@kisanagro.example.com",
    phone: "+91 98765 33445",
    billingAddress: "Village Rajpura, GT Road",
    billingCity: "Ludhiana",
    billingState: "Punjab",
    billingPostalCode: "141008",
    taxId: "03AAGCK5567R1ZB",
  },
];

/** [customerIndex, finalStatus, daysAgo, lines: [productIndex, qty, unitPrice, discount]] */
const DEMO_QUOTATIONS: Array<{
  customer: number;
  status: "draft" | "sent" | "accepted" | "rejected";
  daysAgo: number;
  reference: string;
  lines: Array<[number, number, number, number]>;
}> = [
  {
    customer: 0,
    status: "accepted",
    daysAgo: 28,
    reference: "RFQ/SGP/2451",
    lines: [
      [0, 500, 48.5, 0],
      [1, 120, 310, 1500],
    ],
  },
  {
    customer: 1,
    status: "sent",
    daysAgo: 14,
    reference: "NPP-Q-887",
    lines: [[2, 1000, 22.75, 0]],
  },
  {
    customer: 2,
    status: "rejected",
    daysAgo: 21,
    reference: "ACW/ENQ/19",
    lines: [
      [1, 60, 330, 0],
      [3, 200, 95, 500],
    ],
  },
  { customer: 3, status: "draft", daysAgo: 3, reference: "MRS-2026-04", lines: [[0, 250, 51, 0]] },
  {
    customer: 4,
    status: "sent",
    daysAgo: 7,
    reference: "KAF/PO-PREP/08",
    lines: [
      [2, 750, 24, 0],
      [0, 300, 49.9, 900],
    ],
  },
];

const DEMO_SALES_ORDERS: Array<{
  customer: number;
  confirm: boolean;
  daysAgo: number;
  customerReference: string;
  lines: Array<[number, number, number, number]>;
}> = [
  {
    customer: 0,
    confirm: true,
    daysAgo: 20,
    customerReference: "SGP/PO/7781",
    lines: [
      [0, 500, 48.5, 0],
      [1, 120, 310, 1500],
    ],
  },
  {
    customer: 1,
    confirm: true,
    daysAgo: 11,
    customerReference: "NPP/PO/2210",
    lines: [[2, 800, 22.75, 0]],
  },
  {
    customer: 3,
    confirm: true,
    daysAgo: 5,
    customerReference: "MRS/PO/5512",
    lines: [
      [3, 400, 96, 1000],
      [0, 150, 51, 0],
    ],
  },
  {
    customer: 4,
    confirm: false,
    daysAgo: 2,
    customerReference: "KAF/PO/0912",
    lines: [[2, 300, 24, 0]],
  },
];

const GST_RATE = 18;

function daysAgoDate(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Creates the demo catalog (idempotent by SKU) and returns the rows line items are built from. */
async function seedDemoProducts(
  warehouseId: string,
  userId: string | undefined,
): Promise<Array<{ id: string; sku: string; name: string; unit: string }>> {
  const unitRows = await db.select({ id: units.id, name: units.name }).from(units);
  const unitByName = new Map(unitRows.map((u) => [u.name, u.id]));
  const [productType] = await db
    .select({ id: productTypes.id })
    .from(productTypes)
    .where(eq(productTypes.name, "Finished Good"))
    .limit(1);

  const rows: Array<{ id: string; sku: string; name: string; unit: string }> = [];
  for (const p of DEMO_PRODUCTS) {
    const unitId = unitByName.get(p.unit);
    if (!unitId) throw new Error(`Unit "${p.unit}" is missing — run the unit seeder first.`);

    const [existing] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.sku, p.sku))
      .limit(1);

    const id =
      existing?.id ??
      (
        await createProduct(
          {
            name: p.name,
            sku: p.sku,
            description: "Demo product — safe to delete.",
            unitId,
            productTypeId: productType?.id ?? null,
            itemCategory: p.itemCategory,
            purchaseConversionFactor: 1,
            salesConversionFactor: 1,
            trackInventory: true,
            warehouseId,
            openingStock: p.openingStock,
            reorderLevel: p.reorderLevel,
            minStock: 0,
            maxStock: 0,
            safetyStock: 0,
            costPrice: p.costPrice,
            sellingPrice: p.sellingPrice,
            mrp: p.sellingPrice,
            purchasePrice: p.costPrice,
            openingStockValue: p.openingStock * p.costPrice,
            averageCost: p.costPrice,
            standardCost: p.costPrice,
            taxRate: 18,
            gstPercentage: 18,
          },
          undefined,
          userId,
        )
      ).id;

    rows.push({ id, sku: p.sku, name: p.name, unit: p.unit });
  }
  return rows;
}

/** Deletes everything this seeder creates, so it can be re-run with different data. */
export async function resetDemoData(log: { info: (msg: string) => void } = console): Promise<void> {
  const demoCustomers = await db
    .select({ id: customers.id })
    .from(customers)
    .where(ilike(customers.code, `${DEMO_CODE_PREFIX}%`));
  const ids = demoCustomers.map((c) => c.id);

  if (ids.length > 0) {
    // Line items cascade from their parent document.
    await db.delete(salesOrders).where(inArray(salesOrders.customerId, ids));
    await db.delete(quotations).where(inArray(quotations.customerId, ids));
    await db.delete(customers).where(inArray(customers.id, ids));
  }
  // Inventory rows and stock movements cascade from the product.
  await db.delete(products).where(sql`${products.sku} like ${`${DEMO_SKU_PREFIX}%`}`);
  log.info("Cleared demo data.");
}

export async function seedDemoData(log: { info: (msg: string) => void } = console): Promise<void> {
  const existing = await db
    .select({ id: customers.id })
    .from(customers)
    .where(ilike(customers.code, `${DEMO_CODE_PREFIX}%`))
    .limit(1);
  if (existing.length > 0) {
    log.info("Demo data already seeded — nothing to do.");
    return;
  }

  const [warehouse] = await db.select({ id: warehouses.id }).from(warehouses).limit(1);
  if (!warehouse) {
    throw new Error("No warehouse found — create a warehouse before seeding demo data.");
  }

  const [owner] = await db.select({ id: users.id }).from(users).limit(1);
  const productRows = await seedDemoProducts(warehouse.id, owner?.id);
  log.info(`Seeded ${productRows.length} demo products`);
  function product(i: number) {
    const row = productRows[i % productRows.length];
    if (!row) throw new Error("No active products available for demo line items.");
    return row;
  }

  function customerId(i: number) {
    const id = customerIds[i];
    if (!id) throw new Error(`Demo customer ${i} was not created.`);
    return id;
  }

  const customerIds: string[] = [];
  for (const c of DEMO_CUSTOMERS) {
    const created = await createCustomerService({
      ...c,
      shippingAddress: c.billingAddress,
      shippingCity: c.billingCity,
      shippingState: c.billingState,
      shippingPostalCode: c.billingPostalCode,
      billingCountry: "India",
      shippingCountry: "India",
      notes: "Demo customer — safe to delete.",
    });
    customerIds.push(created.id);
  }
  log.info(`Seeded ${customerIds.length} demo customers`);

  for (const q of DEMO_QUOTATIONS) {
    const issueDate = daysAgoDate(q.daysAgo);
    const expiryDate = daysAgoDate(q.daysAgo - 30);
    const created = await createQuotationService(
      {
        customerId: customerId(q.customer),
        issueDate,
        expiryDate,
        reference: q.reference,
        notes: "Demo quotation — safe to delete.",
        termsAndConditions: "50% advance, balance against delivery. Prices valid for 30 days.",
        items: q.lines.map(([p, quantity, unitPrice, discountAmount]) => ({
          productId: product(p).id,
          sku: product(p).sku,
          description: product(p).name,
          quantity,
          unit: product(p).unit ?? "",
          unitPrice,
          discountAmount,
          taxRate: GST_RATE,
        })),
      },
      owner?.id,
    );
    if (q.status !== "draft") await updateQuotation(created.id, { status: q.status });
  }
  log.info(`Seeded ${DEMO_QUOTATIONS.length} demo quotations`);

  for (const so of DEMO_SALES_ORDERS) {
    const created = await createSalesOrder(
      {
        customerId: customerId(so.customer),
        warehouseId: warehouse.id,
        orderDate: daysAgoDate(so.daysAgo),
        expectedDeliveryDate: daysAgoDate(so.daysAgo - 14),
        customerReference: so.customerReference,
        notes: "Demo sales order — safe to delete.",
        items: so.lines.map(([p, quantityOrdered, unitPrice, discountAmount]) => ({
          productId: product(p).id,
          description: product(p).name,
          quantityOrdered,
          unitPrice,
          discountAmount,
          taxRate: GST_RATE,
        })),
      },
      owner?.id,
    );
    if (so.confirm) await confirmSalesOrder(created.id);
  }
  log.info(`Seeded ${DEMO_SALES_ORDERS.length} demo sales orders`);
}

if (import.meta.main) {
  if (process.argv.includes("--reset")) await resetDemoData();
  await seedDemoData();
  process.exit(0);
}
