import type { CreatePurchaseReturnPayload, PurchaseReturn } from "@/types/purchase-return";

/**
 * Maps an existing purchase return to a create payload for "Duplicate": same
 * supplier/warehouse/PO/GR link/items, fresh return date, reset to draft (create
 * always starts a return as draft server-side). Caller must pass a return whose
 * `items` are populated (the list endpoint omits them — fetch the detail first
 * if duplicating from a list row).
 */
export function toDuplicatePayload(ret: PurchaseReturn): CreatePurchaseReturnPayload {
  return {
    supplierId: ret.supplierId,
    warehouseId: ret.warehouseId,
    purchaseOrderId: ret.purchaseOrderId,
    goodsReceiptId: ret.goodsReceiptId,
    returnDate: new Date().toISOString().slice(0, 10),
    reason: ret.reason,
    notes: ret.notes,
    items: ret.items.map((item) => ({
      productId: item.productId,
      purchaseOrderItemId: item.purchaseOrderItemId ?? undefined,
      goodsReceiptItemId: item.goodsReceiptItemId ?? undefined,
      unit: item.unit,
      returnQuantity: item.returnQuantity,
      unitCost: item.unitCost,
    })),
  };
}
