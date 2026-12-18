import type { QueryClient } from "@tanstack/react-query";
import { goodsReceiptsKeys } from "@/hooks/goods-received";
import { purchaseOrdersKeys } from "@/hooks/purchase-orders";
import { inventoryKeys } from "@/hooks/inventory";
import { stockMovementsKeys } from "@/hooks/stock-movements";
import type { PurchaseReturn } from "@/types/purchase-return";
import { purchaseReturnsKeys } from "./query-keys";

/**
 * Invalidates purchase-return queries after a mutation, plus any PO/GR this
 * return references (their "already returned" quantity may have changed).
 * `full` additionally invalidates inventory + stock movements — only
 * Complete actually changes those; draft create/update/cancel never touch
 * stock (cancel explicitly does not reverse a completed return's inventory
 * effect, per the backend service).
 */
export function invalidatePurchaseReturnQueries(
  queryClient: QueryClient,
  ret: PurchaseReturn,
  options: { full?: boolean } = {},
): void {
  queryClient.invalidateQueries({ queryKey: purchaseReturnsKeys.all });
  if (ret.purchaseOrderId) queryClient.invalidateQueries({ queryKey: purchaseOrdersKeys.all });
  if (ret.goodsReceiptId) queryClient.invalidateQueries({ queryKey: goodsReceiptsKeys.all });
  if (options.full) {
    queryClient.invalidateQueries({ queryKey: purchaseOrdersKeys.all });
    queryClient.invalidateQueries({ queryKey: goodsReceiptsKeys.all });
    queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
    queryClient.invalidateQueries({ queryKey: stockMovementsKeys.all });
  }
}
