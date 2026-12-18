import { and, eq, sql } from "drizzle-orm";
import { BadRequestError } from "@/core";
import {
  db,
  inventory,
  stockMovements,
  type NewStockMovement,
  type StockMovement,
} from "@wareflow/db";

/** Drizzle transaction handle — derived so callers can pass the opaque tx type. */
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Upsert the inventory row for a product+warehouse, ADDING the signed delta.
 * Runs on the provided transaction handle so it stays atomic with the movement insert.
 */
export async function applyInventoryDelta(
  tx: Tx,
  { productId, warehouseId, delta }: { productId: string; warehouseId: string; delta: number },
): Promise<void> {
  // Decreases must be a plain UPDATE: Postgres checks `quantity >= 0` against the
  // would-be INSERT row (quantity = delta < 0) before ON CONFLICT kicks in.
  if (delta < 0) {
    const updated = await tx
      .update(inventory)
      .set({ quantity: sql`${inventory.quantity} + ${delta}`, updatedAt: new Date() })
      .where(and(eq(inventory.productId, productId), eq(inventory.warehouseId, warehouseId)))
      .returning({ id: inventory.id });
    if (updated.length === 0)
      throw new BadRequestError("No stock of this product in this warehouse.");
    return;
  }
  await tx
    .insert(inventory)
    .values({ productId, warehouseId, quantity: delta })
    .onConflictDoUpdate({
      target: [inventory.organizationId, inventory.productId, inventory.warehouseId],
      set: { quantity: sql`${inventory.quantity} + ${delta}`, updatedAt: new Date() },
    });
}

/** Insert a stock movement ledger row and return it. */
export async function insertMovement(
  tx: Tx,
  newMovement: NewStockMovement,
): Promise<StockMovement> {
  const [row] = await tx.insert(stockMovements).values(newMovement).returning();
  return row as StockMovement;
}
