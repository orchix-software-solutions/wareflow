/**
 * Integration test for sales-order delivery → stock ledger.
 * Runs against a throwaway copy of the dev DB: `bun run test` (see package.json).
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { and, eq, sql } from "drizzle-orm";
import {
  customers,
  db,
  inventory,
  salesOrderItems,
  salesOrders,
  stockMovements,
  withOrg,
} from "@wareflow/db";
import { deliverSalesOrder as deliverRaw } from "./sales-orders.service";
import { recordStockMovement } from "@/modules/stock-movements/inventory-movement.service";

if (!process.env.DATABASE_URL?.endsWith("/wareflow_test")) {
  throw new Error("Refusing to run: DATABASE_URL must point at wareflow_test");
}

// Every query runs under RLS as wareflow_app, so it needs a tenant; each call is its own
// transaction exactly like one HTTP request (the concurrency test relies on that).
const DEFAULT_ORG = "08c88a96-e716-4570-bea6-06a2bee8c9ec";
const org = <T>(fn: () => Promise<T>): Promise<T> => withOrg(DEFAULT_ORG, fn);
const deliverSalesOrder = (...args: Parameters<typeof deliverRaw>) =>
  org(() => deliverRaw(...args));

let productId: string;
let warehouseId: string;
let customerId: string;
let startStock: number;
const created: string[] = [];

async function stock(): Promise<number> {
  const [row] = await org(() =>
    db
      .select({ q: inventory.quantity })
      .from(inventory)
      .where(and(eq(inventory.productId, productId), eq(inventory.warehouseId, warehouseId))),
  );
  return row?.q ?? 0;
}

async function makeOrder(qty: number): Promise<{ orderId: string; itemId: string }> {
  const [order] = await org(() =>
    db
      .insert(salesOrders)
      .values({
        soNumber: `TEST-${crypto.randomUUID()}`,
        customerId,
        warehouseId,
        status: "confirmed",
        orderDate: new Date(),
      })
      .returning(),
  );
  const [item] = await org(() =>
    db
      .insert(salesOrderItems)
      .values({ salesOrderId: order!.id, productId, unit: "pcs", quantityOrdered: qty })
      .returning(),
  );
  created.push(order!.id);
  return { orderId: order!.id, itemId: item!.id };
}

beforeAll(() =>
  org(async () => {
    const [inv] = await db
      .select()
      .from(inventory)
      .where(sql`${inventory.quantity} >= 20`)
      .limit(1);
    const [cust] = await db.select({ id: customers.id }).from(customers).limit(1);
    if (!inv || !cust)
      throw new Error("Test DB needs one customer and one product with >= 20 in stock");
    productId = inv.productId;
    warehouseId = inv.warehouseId;
    customerId = cust.id;
    startStock = inv.quantity;
  }),
);

afterAll(() =>
  org(async () => {
    for (const id of created) {
      await db.delete(stockMovements).where(eq(stockMovements.referenceId, id));
      await db.delete(salesOrders).where(eq(salesOrders.id, id));
    }
    await db
      .update(inventory)
      .set({ quantity: startStock })
      .where(and(eq(inventory.productId, productId), eq(inventory.warehouseId, warehouseId)));
  }),
);

describe("deliverSalesOrder", () => {
  test("partial then full delivery deducts stock and writes the ledger", async () => {
    const before = await stock();
    const { orderId, itemId } = await makeOrder(5);

    const partial = await deliverSalesOrder(
      orderId,
      { items: [{ itemId, quantity: 2 }] },
      undefined,
    );
    expect(partial.status).toBe("partially_delivered");
    expect(await stock()).toBe(before - 2);

    const full = await deliverSalesOrder(orderId, {}, undefined);
    expect(full.status).toBe("delivered");
    expect(await stock()).toBe(before - 5);

    const moves = await org(() =>
      db.select().from(stockMovements).where(eq(stockMovements.referenceId, orderId)),
    );
    expect(moves.map((m) => m.quantity).sort((a, b) => a - b)).toEqual([-3, -2]);
    expect(moves.every((m) => m.type === "sale")).toBe(true);
  });

  test("cannot deliver more than ordered, or deliver a finished order", async () => {
    const { orderId, itemId } = await makeOrder(3);
    await expect(
      deliverSalesOrder(orderId, { items: [{ itemId, quantity: 4 }] }, undefined),
    ).rejects.toThrow("only 3 left");
    await deliverSalesOrder(orderId, {}, undefined);
    await expect(deliverSalesOrder(orderId, {}, undefined)).rejects.toThrow('status "delivered"');
  });

  test("not enough stock: nothing changes (all-or-nothing)", async () => {
    const before = await stock();
    const { orderId, itemId } = await makeOrder(before + 1);
    await expect(deliverSalesOrder(orderId, {}, undefined)).rejects.toThrow("in stock");

    expect(await stock()).toBe(before);
    const [line] = await org(() =>
      db.select().from(salesOrderItems).where(eq(salesOrderItems.id, itemId)),
    );
    expect(line!.quantityDelivered).toBe(0);
  });

  test("two people delivering the same order at once ship it only once", async () => {
    const before = await stock();
    const { orderId } = await makeOrder(4);
    const results = await Promise.allSettled([
      deliverSalesOrder(orderId, {}, undefined),
      deliverSalesOrder(orderId, {}, undefined),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await stock()).toBe(before - 4);
  });

  test("database refuses negative stock even if code forgets to check", async () => {
    const before = await stock();
    await expect(
      org(() =>
        recordStockMovement({
          productId,
          warehouseId,
          type: "stock_adjustment",
          quantity: -(before + 1),
          referenceType: "stock_adjustment",
        }),
      ),
    ).rejects.toThrow();
    expect(await stock()).toBe(before);
  });
});
