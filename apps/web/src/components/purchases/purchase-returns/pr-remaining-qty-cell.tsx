"use client";

import { useEffect } from "react";
import { useReturnableQuantity } from "@/hooks/purchase-returns";

interface RemainingQtyCellProps {
  purchaseOrderItemId: string;
  onRemainingChange?: (remaining: number | undefined) => void;
}

/**
 * Displays the live "already returned / remaining" quantity for one line's
 * purchase order item, and reports the remaining value up to the parent form
 * for submit-time validation. A separate component (not a hook call inside
 * `.map`) because each table row needs its own `useReturnableQuantity` call —
 * this is the correct way to call a hook per dynamic row without breaking the
 * Rules of Hooks.
 */
export function RemainingQtyCell({
  purchaseOrderItemId,
  onRemainingChange,
}: RemainingQtyCellProps) {
  const { data, isLoading } = useReturnableQuantity(purchaseOrderItemId);

  useEffect(() => {
    onRemainingChange?.(data?.remaining);
  }, [data?.remaining, onRemainingChange]);

  if (isLoading) return <span className="text-slate-400">…</span>;

  return (
    <span className="text-slate-600">
      {data?.totalReturned ?? 0} returned / {data?.remaining ?? 0} left
    </span>
  );
}
