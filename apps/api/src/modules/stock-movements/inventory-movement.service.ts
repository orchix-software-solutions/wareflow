import { db, type StockMovement } from "@wareflow/db";
import { generateNextId } from "@/modules/id-configurations/id-configurations.service";
import { applyInventoryDelta, insertMovement, type Tx } from "./inventory-movement.repository";
import type { MovementType, ReferenceType } from "./stock-movements.types";

export interface RecordMovementInput {
  productId: string;
  warehouseId: string;
  type: MovementType;
  quantity: number; // signed: positive = stock in, negative = stock out
  referenceType: ReferenceType;
  referenceId?: string | null;
  referenceNumber?: string | null;
  note?: string | null;
  createdBy?: string | null;
}

/**
 * THE SINGLE ENTRY POINT for every inventory change in the application.
 *
 * No module may insert into `stock_movements` or mutate `inventory.quantity`
 * directly — they MUST call this. Inventory delta + movement insert happen in one
 * transaction, so inventory can never change without a matching ledger row.
 *
 * Pass `outerTx` to join a caller's transaction (e.g. a delivery that must
 * update order lines and stock together or not at all).
 */
export async function recordStockMovement(
  input: RecordMovementInput,
  outerTx?: Tx,
): Promise<StockMovement> {
  if (outerTx) return record(outerTx, input);
  return db.transaction((tx) => record(tx, input));
}

async function record(tx: Tx, input: RecordMovementInput): Promise<StockMovement> {
  await applyInventoryDelta(tx, {
    productId: input.productId,
    warehouseId: input.warehouseId,
    delta: input.quantity,
  });

  // Fallback when the id-config module is disabled (generateNextId → null).
  const movementNumber =
    (await generateNextId("stock_movements")) ?? `MOV-${new Date().toISOString()}`;

  return insertMovement(tx, {
    movementNumber,
    productId: input.productId,
    warehouseId: input.warehouseId,
    type: input.type,
    quantity: input.quantity,
    referenceType: input.referenceType,
    referenceId: input.referenceId ?? null,
    referenceNumber: input.referenceNumber ?? null,
    note: input.note ?? null,
    createdBy: input.createdBy ?? null,
  });
}
