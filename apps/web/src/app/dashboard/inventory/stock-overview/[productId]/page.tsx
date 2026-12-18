"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable } from "@/components/common/data-table";
import type { Column } from "@/components/common/data-table";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { StatCard } from "@/components/common/stat-card";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { useCurrencyFormat } from "@/hooks/general";
import { useStockOverviewDetail } from "@/hooks/inventory";
import { useStockMovements } from "@/hooks/stock-movements";
import { cn } from "@/lib/utils";
import type { StockStatus, WarehouseStock } from "@/types/inventory";
import type { StockMovementItem } from "@/types/stock-movements";

const STOCK_STATUS_CONFIG = {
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
    text: "text-[#B91C1C]",
    bg: "bg-[rgba(220,53,69,0.08)]",
    label: "Out of Stock",
  },
};

function StockBadge({ status }: { status: StockStatus }) {
  const c = STOCK_STATUS_CONFIG[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium",
        c.bg,
        c.text,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", c.dot)} />
      {c.label}
    </span>
  );
}

function DetailField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 text-[14px] text-slate-900">{value ?? "—"}</dd>
    </div>
  );
}

export default function StockOverviewDetailPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = use(params);
  const router = useRouter();
  const { data, isLoading } = useStockOverviewDetail(productId);
  const currency = useCurrencyFormat();
  const { data: movementsData } = useStockMovements({ productId, limit: 10, order: "desc" });

  usePageHeader(data?.product.name ?? "Inventory Details", "Product inventory across warehouses.");
  useSeo(data?.product.name ?? "Inventory Details", "View inventory details for this product.");

  if (isLoading) return <FullPageSpinner />;
  if (!data) return <p className="text-[14px] text-slate-500">Product not found.</p>;

  const { product, warehouseStock, summary } = data;

  const columns: Column<WarehouseStock>[] = [
    {
      id: "warehouseName",
      header: "Warehouse",
      accessor: (row) => row.warehouseName,
      isPrimary: true,
    },
    {
      id: "availableStock",
      header: "Available Stock",
      align: "right",
      accessor: (row) => row.availableStock,
    },
    {
      id: "reorderLevel",
      header: "Reorder Level",
      align: "right",
      accessor: (row) => row.reorderLevel,
    },
    {
      id: "inventoryValue",
      header: "Inventory Value",
      align: "right",
      accessor: (row) => currency.format(row.inventoryValue),
    },
    {
      id: "stockStatus",
      header: "Status",
      accessor: (row) => <StockBadge status={row.stockStatus} />,
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => router.push("/dashboard/inventory/stock-overview")}
        >
          Back
        </Button>
        <h1 className="text-[17px] font-semibold text-slate-900">{product.name}</h1>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-4">
          <Avatar
            name={product.name}
            src={product.imageUrl ?? undefined}
            size="lg"
            className="rounded-lg"
          />
          <div className="min-w-0">
            <h2 className="truncate text-[17px] font-semibold text-slate-900">{product.name}</h2>
            {product.code && <p className="mt-0.5 text-[13px] text-slate-500">{product.code}</p>}
            <div className="mt-2">
              <StatusBadge status={product.productStatus} />
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Product Details</h2>
        <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <DetailField label="Product Code" value={product.code} />
          <DetailField label="SKU" value={product.sku} />
          <DetailField label="Barcode" value={product.barcode} />
          <DetailField
            label="Unit"
            value={
              product.unitSymbol ? `${product.unitName} (${product.unitSymbol})` : product.unitName
            }
          />
          <DetailField label="Cost Price" value={currency.format(product.costPrice)} />
          <DetailField label="Selling Price" value={currency.format(product.sellingPrice)} />
          <DetailField label="Reorder Level" value={product.reorderLevel} />
        </dl>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Stock" value={String(summary.totalStock)} />
        <StatCard label="Inventory Value" value={currency.format(summary.totalInventoryValue)} />
        <StatCard label="Warehouses Holding Stock" value={String(summary.warehouseCount)} />
      </div>

      <Card className="p-6">
        <h2 className="mb-4 text-[15px] font-semibold text-slate-900">Warehouse Stock</h2>
        <DataTable
          data={warehouseStock}
          columns={columns}
          getRowId={(row) => row.warehouseId}
          density="compact"
        />
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 text-[15px] font-semibold text-slate-900">Recent Stock Movements</h2>
        <DataTable<StockMovementItem>
          data={movementsData?.data ?? []}
          columns={[
            {
              id: "datetime",
              header: "Date & Time",
              accessor: (row) => <DateTimeCell date={row.createdAt} />,
              minWidth: "150px",
            },
            {
              id: "warehouse",
              header: "Warehouse",
              accessor: (row) => (
                <span className="text-[13px] text-slate-600">{row.warehouseName}</span>
              ),
              minWidth: "130px",
            },
            {
              id: "type",
              header: "Type",
              accessor: (row) => (
                <span className="inline-flex whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-[12px] font-medium text-slate-700">
                  {row.type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                </span>
              ),
              minWidth: "140px",
            },
            {
              id: "quantity",
              header: "Quantity",
              align: "right",
              accessor: (row) => (
                <span
                  className={cn(
                    "font-semibold",
                    row.quantity > 0 ? "text-emerald-600" : "text-red-600",
                  )}
                >
                  {row.quantity > 0 ? `+${row.quantity}` : row.quantity}
                </span>
              ),
              minWidth: "90px",
            },
            {
              id: "reference",
              header: "Reference",
              accessor: (row) => (
                <span className="text-[13px] text-slate-500">{row.referenceNumber ?? "—"}</span>
              ),
              minWidth: "130px",
            },
          ]}
          getRowId={(row) => row.id}
          density="compact"
          emptyState={
            <p className="py-6 text-center text-[14px] text-slate-400">No stock movements yet.</p>
          }
        />
      </Card>
    </div>
  );
}
