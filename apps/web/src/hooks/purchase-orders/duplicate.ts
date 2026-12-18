import type { CreatePurchaseOrderPayload, PurchaseOrder } from "@/types/purchase-order";

/**
 * Maps an existing purchase order to a create payload for "Duplicate": same
 * supplier/warehouse/items/notes, fresh order date, reset to draft (create
 * always starts a PO as draft server-side). Caller must pass an order whose
 * `items` are populated (the list endpoint omits them — fetch the detail
 * first if duplicating from a list row).
 */
export function toDuplicatePayload(order: PurchaseOrder): CreatePurchaseOrderPayload {
  return {
    supplierId: order.supplierId,
    warehouseId: order.warehouseId,
    orderDate: new Date().toISOString(),
    expectedDate: null,
    notes: order.notes,
    shippingAmount: order.shippingAmount,
    items: order.items.map((item) => ({
      productId: item.productId,
      description: item.description,
      quantityOrdered: item.quantityOrdered,
      unitCost: item.unitCost,
      discountAmount: item.discountAmount,
      taxRate: item.taxRate,
    })),
  };
}
