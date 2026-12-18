import { cn } from "@/lib/utils";
import type { StockStatus } from "@/types/product";

const STOCK_CONFIG: Record<StockStatus, { dot: string; text: string; bg: string; label: string }> =
  {
    in_stock: {
      dot: "bg-[#28A745]",
      text: "text-[#1E7A34]",
      bg: "bg-[rgba(40,167,69,0.08)]",
      label: "In Stock",
    },
    low_stock: {
      dot: "bg-[#EA580C]",
      text: "text-[#C2410C]",
      bg: "bg-[rgba(234,88,12,0.08)]",
      label: "Low Stock",
    },
    out_of_stock: {
      dot: "bg-[#DC3545]",
      text: "text-brand-600",
      bg: "bg-[rgba(220,53,69,0.08)]",
      label: "Out of Stock",
    },
  };

export function StockBadge({ status }: { status: StockStatus }) {
  const config = STOCK_CONFIG[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium",
        config.bg,
        config.text,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", config.dot)} />
      {config.label}
    </span>
  );
}
