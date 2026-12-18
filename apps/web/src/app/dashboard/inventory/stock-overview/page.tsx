"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Eye } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useDebounce } from "@/hooks/use-debounce";
import { useStockOverview } from "@/hooks/inventory";
import { useWarehouseOptions } from "@/hooks/warehouses";
import { useCurrencyFormat } from "@/hooks/general";
import { PageToolbar } from "@/components/common/page-toolbar";
import { DataTable } from "@/components/common/data-table";
import type { Column } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { ActionMenu } from "@/components/common/action-menu";
import { FilterDrawer, countActiveFilters } from "@/components/common/filter-drawer";
import type { FilterGroup } from "@/components/common/filter-drawer";
import { ActiveFilterChips } from "@/components/common/active-filter-chips";
import { StatCard } from "@/components/common/stat-card";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { StockOverviewItem, StockStatus } from "@/types/inventory";

const DEFAULT_PAGE_SIZE = 50;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORT_FIELDS = ["name", "sku", "availablestock", "inventoryvalue", "updatedat"] as const;
type SortField = (typeof SORT_FIELDS)[number];
const DEFAULT_SORT: SortField = "name";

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
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium",
        c.bg,
        c.text,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", c.dot)} />
      {c.label}
    </span>
  );
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}

function exportToCsv(rows: StockOverviewItem[]) {
  const header = [
    "Product Name",
    "Product Code",
    "SKU",
    "Warehouse",
    "Available Stock",
    "Reorder Level",
    "Inventory Value",
    "Stock Status",
    "Updated At",
  ];
  const body = rows.map((r) => [
    r.productName,
    r.productCode ?? "",
    r.sku,
    r.warehouseName,
    String(r.availableStock),
    String(r.reorderLevel),
    String(r.inventoryValue),
    r.stockStatus,
    r.updatedAt,
  ]);
  const csv = [header, ...body]
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "stock-overview.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function StockOverviewContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currency = useCurrencyFormat();

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [filterValues, setFilterValues] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    for (const key of ["warehouse", "stockstatus", "productstatus"]) {
      const value = searchParams.get(key);
      if (value) initial[key] = [value];
    }
    return initial;
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortField>(() => {
    const raw = searchParams.get("sortby");
    return raw && (SORT_FIELDS as readonly string[]).includes(raw)
      ? (raw as SortField)
      : DEFAULT_SORT;
  });
  const [order, setOrder] = useState<"asc" | "desc">(() =>
    searchParams.get("order") === "desc" ? "desc" : "asc",
  );
  const [page, setPage] = useState(() => parsePositiveInt(searchParams.get("page"), 1));
  const [limit, setLimit] = useState(() =>
    parsePositiveInt(searchParams.get("limit"), DEFAULT_PAGE_SIZE),
  );

  const debouncedSearch = useDebounce(search, 300);
  const warehouseFilter = filterValues.warehouse?.[0] ?? "";
  const stockStatusFilter = filterValues.stockstatus?.[0] ?? "";
  const productStatusFilter = filterValues.productstatus?.[0] ?? "";

  const { data: warehouseOptions = [] } = useWarehouseOptions();

  const { data, isLoading } = useStockOverview({
    page,
    limit,
    search: debouncedSearch.trim() || undefined,
    warehouseId: warehouseFilter || undefined,
    stockStatus: (stockStatusFilter as StockStatus) || undefined,
    productStatus: (productStatusFilter as "active" | "inactive") || undefined,
    sort: sortBy,
    order,
  });

  const rows = data?.data ?? [];
  const total = data?.meta?.total ?? 0;
  const summary = data?.summary;

  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (warehouseFilter) params.set("warehouse", warehouseFilter);
      if (stockStatusFilter) params.set("stockstatus", stockStatusFilter);
      if (productStatusFilter) params.set("productstatus", productStatusFilter);
      if (page > 1) params.set("page", String(page));
      if (limit !== DEFAULT_PAGE_SIZE) params.set("limit", String(limit));
      if (sortBy !== DEFAULT_SORT) params.set("sortby", sortBy);
      if (order !== "asc") params.set("order", order);
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }, 300);
    return () => {
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    };
  }, [
    search,
    warehouseFilter,
    stockStatusFilter,
    productStatusFilter,
    page,
    limit,
    sortBy,
    order,
    pathname,
    router,
  ]);

  const filterGroups: FilterGroup[] = useMemo(
    () => [
      {
        id: "warehouse",
        label: "Warehouse",
        type: "single",
        options: warehouseOptions.map((w) => ({ label: w.name, value: w.id })),
      },
      {
        id: "stockstatus",
        label: "Stock Status",
        type: "single",
        options: [
          { value: "in_stock", label: "In Stock" },
          { value: "low_stock", label: "Low Stock" },
          { value: "out_of_stock", label: "Out of Stock" },
        ],
      },
      {
        id: "productstatus",
        label: "Product Status",
        type: "single",
        options: [
          { value: "active", label: "Active" },
          { value: "inactive", label: "Inactive" },
        ],
      },
    ],
    [warehouseOptions],
  );

  const handleReset = () => {
    setSearch("");
    setFilterValues({});
    setSortBy(DEFAULT_SORT);
    setOrder("asc");
    setPage(1);
    setLimit(DEFAULT_PAGE_SIZE);
  };

  const columns: Column<StockOverviewItem>[] = [
    {
      id: "image",
      header: "",
      accessor: (row) => (
        <Avatar
          name={row.productName}
          src={row.imageUrl ?? undefined}
          size="sm"
          className="rounded-lg"
        />
      ),
      width: "56px",
    },
    {
      id: "name",
      header: "Product",
      accessor: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-slate-900">{row.productName}</p>
          {row.productCode && (
            <button
              type="button"
              onClick={() => router.push(`/dashboard/products/${row.productId}`)}
              className="text-[12px] text-brand-600 hover:underline focus:outline-none"
            >
              {row.productCode}
            </button>
          )}
        </div>
      ),
      sortable: true,
      isPrimary: true,
      minWidth: "200px",
    },
    {
      id: "warehouse",
      header: "Warehouse",
      accessor: (row) => <span className="text-[13px] text-slate-600">{row.warehouseName}</span>,
      width: "160px",
    },
    {
      id: "availablestock",
      header: "Available Stock",
      accessor: (row) => <span className="font-medium text-slate-900">{row.availableStock}</span>,
      sortable: true,
      align: "right",
      width: "130px",
    },
    {
      id: "inventoryvalue",
      header: "Inventory Value",
      accessor: (row) => (
        <span className="font-medium text-slate-900">{currency.format(row.inventoryValue)}</span>
      ),
      sortable: true,
      align: "right",
      width: "140px",
    },
    {
      id: "stockStatus",
      header: "Stock Status",
      accessor: (row) => <StockBadge status={row.stockStatus} />,
      width: "140px",
    },
    {
      id: "actions",
      header: "",
      accessor: (row) => (
        <div className="flex justify-end">
          <ActionMenu
            items={[
              {
                id: "view-product",
                label: "View Product",
                icon: <Eye />,
                onClick: () => router.push(`/dashboard/products/${row.productId}`),
              },
              {
                id: "view-inventory",
                label: "View Inventory Details",
                icon: <Eye />,
                onClick: () => router.push(`/dashboard/inventory/stock-overview/${row.productId}`),
              },
            ]}
          />
        </div>
      ),
      align: "right",
      width: "60px",
    },
  ];

  const hasActiveQuery = Boolean(
    debouncedSearch.trim() || warehouseFilter || stockStatusFilter || productStatusFilter,
  );
  const emptyState = hasActiveQuery ? (
    <EmptyState
      title="No Matching Stock"
      description="Try adjusting your search or filters."
      action={
        <Button variant="outline" onClick={handleReset}>
          Reset Filters
        </Button>
      }
    />
  ) : (
    <EmptyState
      title="No Stock Data"
      description="Stock data will appear here once inventory is added."
    />
  );

  usePageHeader("Stock Overview", "Real-time inventory across all warehouses.");
  useSeo(
    "Stock Overview",
    "Monitor real-time inventory levels, stock status, and inventory value across all warehouses.",
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total Products" value={String(summary?.totalProducts ?? 0)} />
        <StatCard label="Total Inventory" value={String(summary?.totalInventoryQuantity ?? 0)} />
        <StatCard
          label="Inventory Value"
          value={summary ? currency.format(summary.totalInventoryValue) : "—"}
        />
        <StatCard label="Low Stock" value={String(summary?.lowStockCount ?? 0)} />
        <StatCard label="Out of Stock" value={String(summary?.outOfStockCount ?? 0)} />
      </div>

      <PageToolbar
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search by name, SKU, or barcode..."
        onOpenFilters={() => setFiltersOpen(true)}
        activeFilterCount={countActiveFilters(filterValues)}
        onReset={handleReset}
        onExport={() => exportToCsv(rows)}
      />

      <FilterDrawer
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filter Stock"
        description="Narrow down inventory by warehouse and status."
        groups={filterGroups}
        values={filterValues}
        onChange={(values) => {
          setFilterValues(values);
          setPage(1);
        }}
        onReset={() => {
          setFilterValues({});
          setPage(1);
        }}
      />

      <ActiveFilterChips
        groups={filterGroups}
        values={filterValues}
        onRemoveGroup={(groupId) => {
          setFilterValues((prev) => {
            const next = { ...prev };
            delete next[groupId];
            return next;
          });
          setPage(1);
        }}
        onClearAll={() => {
          setFilterValues({});
          setPage(1);
        }}
      />

      <DataTable<StockOverviewItem>
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        isLoading={isLoading}
        emptyState={emptyState}
        density="compact"
        bodyHeight="560px"
        sorting={{
          sortBy,
          order,
          onSortChange: (id, o) => {
            setSortBy(id as SortField);
            setOrder(o);
            setPage(1);
          },
        }}
        pagination={{
          page,
          limit,
          total,
          pageSizeOptions: PAGE_SIZE_OPTIONS,
          onPageChange: setPage,
          onLimitChange: (l) => {
            setLimit(l);
            setPage(1);
          },
        }}
      />
    </div>
  );
}

export default function StockOverviewPage() {
  return (
    <Suspense fallback={null}>
      <StockOverviewContent />
    </Suspense>
  );
}
