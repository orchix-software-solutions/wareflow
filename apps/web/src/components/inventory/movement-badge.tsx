import { cn } from "@/lib/utils";
import type { ReferenceType, StockMovementType } from "@/types/stock-movements";

const MOVEMENT_TYPE_CONFIG: Record<StockMovementType, { label: string; text: string; bg: string }> =
  {
    opening_stock: {
      label: "Opening Stock",
      text: "text-[#475569]",
      bg: "bg-[rgba(100,116,139,0.10)]",
    },
    purchase_receipt: {
      label: "Purchase Receipt",
      text: "text-[#047857]",
      bg: "bg-[rgba(16,185,129,0.10)]",
    },
    purchase_return: {
      label: "Purchase Return",
      text: "text-[#C2410C]",
      bg: "bg-[rgba(234,88,12,0.10)]",
    },
    sale: { label: "Sale", text: "text-[#1D4ED8]", bg: "bg-[rgba(59,130,246,0.10)]" },
    sales_return: {
      label: "Sales Return",
      text: "text-[#0E7490]",
      bg: "bg-[rgba(6,182,212,0.10)]",
    },
    stock_adjustment: {
      label: "Stock Adjustment",
      text: "text-[#6D28D9]",
      bg: "bg-[rgba(139,92,246,0.10)]",
    },
    stock_transfer_in: {
      label: "Transfer In",
      text: "text-[#0F766E]",
      bg: "bg-[rgba(20,184,166,0.10)]",
    },
    stock_transfer_out: {
      label: "Transfer Out",
      text: "text-[#A21CAF]",
      bg: "bg-[rgba(217,70,239,0.10)]",
    },
  };

export function movementTypeLabel(type: StockMovementType): string {
  return MOVEMENT_TYPE_CONFIG[type]?.label ?? type;
}

export function MovementBadge({ type }: { type: StockMovementType }) {
  const c = MOVEMENT_TYPE_CONFIG[type];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap",
        c.bg,
        c.text,
      )}
    >
      {c.label}
    </span>
  );
}

const REFERENCE_TYPE_LABELS: Record<ReferenceType, string> = {
  product: "Product",
  purchase_order: "Purchase Order",
  goods_received: "Goods Receipt",
  purchase_return: "Purchase Return",
  sales_order: "Sales Order",
  stock_adjustment: "Stock Adjustment",
  stock_transfer: "Stock Transfer",
};

export function referenceTypeLabel(type: ReferenceType): string {
  return REFERENCE_TYPE_LABELS[type] ?? type;
}

/** Link to the originating document; null when the type has no destination route. */
export function referenceHref(type: ReferenceType, referenceId: string): string | null {
  switch (type) {
    case "purchase_order":
      return `/dashboard/purchases/purchase-orders/${referenceId}`;
    case "goods_received":
      return `/dashboard/purchases/goods-received/${referenceId}`;
    case "purchase_return":
      return `/dashboard/purchases/returns/${referenceId}`;
    case "stock_adjustment":
      return `/dashboard/inventory/adjustments/${referenceId}`;
    case "stock_transfer":
      return `/dashboard/inventory/transfers/${referenceId}`;
    case "sales_order":
      return `/dashboard/sales/${referenceId}`;
    case "product":
      return `/dashboard/products/${referenceId}`;
    default:
      return null;
  }
}
