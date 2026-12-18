"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Eye } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useDebounce } from "@/hooks/use-debounce";
import { useStockMovements } from "@/hooks/stock-movements";
import { useWarehouseOptions } from "@/hooks/warehouses";
import { PageToolbar } from "@/components/common/page-toolbar";
import { DataTable } from "@/components/common/data-table";
import type { Column } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { ActionMenu } from "@/components/common/action-menu";
import { FilterDrawer, countActiveFilters } from "@/components/common/filter-drawer";
import type { FilterGroup } from "@/components/common/filter-drawer";
import { ActiveFilterChips } from "@/components/common/active-filter-chips";
import { StatCard } from "@/components/common/stat-card";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { DateRangePicker } from "@/components/common/date-range-picker";
import type { DateRange } from "@/components/common/date-range-picker";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  MovementBadge,
  movementTypeLabel,
  referenceTypeLabel,
} from "@/components/inventory/movement-badge";
import type { StockMovementItem, StockMovementType } from "@/types/stock-movements";

const DEFAULT_PAGE_SIZE = 50;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORT_FIELDS = ["datetime", "quantity", "type", "product", "warehouse"] as const;
type SortField = (typeof SORT_FIELDS)[number];
const DEFAULT_SORT: SortField = "datetime";

const MOVEMENT_TYPES: StockMovementType[] = [
  "opening_stock",
  "purchase_receipt",
  "purchase_return",
  "sale",
  "sales_return",
  "stock_adjustment",
  "stock_transfer_in",
  "stock_transfer_out",
];

function parsePositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}

/** yyyy-mm-dd for URL params (local date, no timezone drift). */
function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function parseDateKey(value: string | null): Date | null {
  if (!value) return null;
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function QuantityCell({ quantity }: { quantity: number }) {
  return (
    <span
      className={cn(
        "font-medium tabular-nums",
        quantity > 0 ? "text-[#1E7A34]" : quantity < 0 ? "text-[#B91C1C]" : "text-slate-600",
      )}
    >
      {quantity > 0 ? `+${quantity}` : quantity}
    </span>
  );
}

function exportToCsv(rows: StockMovementItem[]) {
  const header = [
    "Movement Number",
    "Date & Time",
    "Product Name",
    "Product Code",
    "SKU",
    "Warehouse",
    "Movement Type",
    "Quantity",
    "Reference Type",
    "Reference Number",
    "User",
  ];
  const body = rows.map((r) => [
    r.movementNumber,
    r.createdAt,
    r.productName,
    r.productCode ?? "",
    r.sku,
    r.warehouseName,
    movementTypeLabel(r.type),
    String(r.quantity),
    referenceTypeLabel(r.referenceType),
    r.referenceNumber ?? "",
    r.userName ?? "",
  ]);
  const csv = [header, ...body]
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "stock-movements.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function StockMovementsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [filterValues, setFilterValues] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    for (const key of ["warehouse", "type", "user"]) {
      const value = searchParams.get(key);
      if (value) initial[key] = [value];
    }
    return initial;
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>(() => ({
    from: parseDateKey(searchParams.get("datefrom")),
    to: parseDateKey(searchParams.get("dateto")),
  }));
  const [sortBy, setSortBy] = useState<SortField>(() => {
    const raw = searchParams.get("sortby");
    return raw && (SORT_FIELDS as readonly string[]).includes(raw)
      ? (raw as SortField)
      : DEFAULT_SORT;
  });
  const [order, setOrder] = useState<"asc" | "desc">(() =>
    searchParams.get("order") === "asc" ? "asc" : "desc",
  );
  const [page, setPage] = useState(() => parsePositiveInt(searchParams.get("page"), 1));
  const [limit, setLimit] = useState(() =>
    parsePositiveInt(searchParams.get("limit"), DEFAULT_PAGE_SIZE),
  );

  const debouncedSearch = useDebounce(search, 300);
  const warehouseFilter = filterValues.warehouse?.[0] ?? "";
  const typeFilter = filterValues.type?.[0] ?? "";
  const userFilter = filterValues.user?.[0] ?? "";
  const dateFrom = dateRange.from ? toDateKey(dateRange.from) : "";
  const dateTo = dateRange.to ? toDateKey(dateRange.to) : "";

  const { data: warehouseOptions = [] } = useWarehouseOptions();

  const { data, isLoading } = useStockMovements({
    page,
    limit,
    search: debouncedSearch.trim() || undefined,
    warehouseId: warehouseFilter || undefined,
    type: (typeFilter as StockMovementType) || undefined,
    userId: userFilter || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    sort: sortBy,
    order,
  });

  const rows = data?.data ?? [];
  const total = data?.meta?.total ?? 0;
  const summary = data?.summary;

  // ponytail: no users API/hook exists — derive filter options from loaded rows.
  // Add a dedicated users-options hook when the users module ships a list endpoint.
  const userOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const r of rows) {
      if (r.userId && r.userName && !seen.has(r.userId)) seen.set(r.userId, r.userName);
    }
    // keep the active user selectable even if it's not on the current page
    if (userFilter && !seen.has(userFilter)) seen.set(userFilter, userFilter);
    return Array.from(seen, ([value, label]) => ({ value, label }));
  }, [rows, userFilter]);

  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (warehouseFilter) params.set("warehouse", warehouseFilter);
      if (typeFilter) params.set("type", typeFilter);
      if (userFilter) params.set("user", userFilter);
      if (dateFrom) params.set("datefrom", dateFrom);
      if (dateTo) params.set("dateto", dateTo);
      if (page > 1) params.set("page", String(page));
      if (limit !== DEFAULT_PAGE_SIZE) params.set("limit", String(limit));
      if (sortBy !== DEFAULT_SORT) params.set("sortby", sortBy);
      if (order !== "desc") params.set("order", order);
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }, 300);
    return () => {
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    };
  }, [
    search,
    warehouseFilter,
    typeFilter,
    userFilter,
    dateFrom,
    dateTo,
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
        id: "type",
        label: "Movement Type",
        type: "single",
        options: MOVEMENT_TYPES.map((t) => ({ value: t, label: movementTypeLabel(t) })),
      },
      {
        id: "user",
        label: "User",
        type: "single",
        options: userOptions,
      },
    ],
    [warehouseOptions, userOptions],
  );

  const handleReset = () => {
    setSearch("");
    setFilterValues({});
    setDateRange({ from: null, to: null });
    setSortBy(DEFAULT_SORT);
    setOrder("desc");
    setPage(1);
    setLimit(DEFAULT_PAGE_SIZE);
  };

  const columns: Column<StockMovementItem>[] = [
    {
      id: "datetime",
      header: "Date & Time",
      accessor: (row) => <DateTimeCell date={row.createdAt} />,
      sortable: true,
      minWidth: "160px",
    },
    {
      id: "product",
      header: "Product",
      accessor: (row) => (
        <div className="flex items-center gap-2.5">
          <Avatar
            name={row.productName}
            src={row.imageUrl ?? undefined}
            size="sm"
            className="rounded-lg"
          />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900">{row.productName}</p>
            {row.productCode && <p className="text-[12px] text-slate-500">{row.productCode}</p>}
          </div>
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
      sortable: true,
      minWidth: "140px",
    },
    {
      id: "type",
      header: "Movement Type",
      accessor: (row) => <MovementBadge type={row.type} />,
      sortable: true,
      minWidth: "160px",
    },
    {
      id: "quantity",
      header: "Quantity",
      accessor: (row) => <QuantityCell quantity={row.quantity} />,
      sortable: true,
      align: "right",
      minWidth: "100px",
    },
    {
      id: "reference",
      header: "Reference",
      accessor: (row) => {
        const href =
          row.referenceType === "goods_received" && row.referenceId
            ? `/dashboard/purchases/goods-received/${row.referenceId}`
            : null;
        return (
          <div className="min-w-0">
            <p className="text-[13px] text-slate-700">{referenceTypeLabel(row.referenceType)}</p>
            {row.referenceNumber &&
              (href ? (
                <button
                  type="button"
                  onClick={() => router.push(href)}
                  className="truncate text-[12px] text-brand-600 hover:underline focus:outline-none"
                >
                  {row.referenceNumber}
                </button>
              ) : (
                <p className="truncate text-[12px] text-slate-500">{row.referenceNumber}</p>
              ))}
          </div>
        );
      },
      hideOnMobile: true,
      minWidth: "160px",
    },
    {
      id: "user",
      header: "User",
      accessor: (row) => <span className="text-[13px] text-slate-600">{row.userName ?? "—"}</span>,
      hideOnMobile: true,
      minWidth: "120px",
    },
    {
      id: "actions",
      header: "",
      accessor: (row) => (
        <div className="flex justify-end">
          <ActionMenu
            items={[
              {
                id: "view-details",
                label: "View Details",
                icon: <Eye />,
                onClick: () => router.push(`/dashboard/inventory/stock-movements/${row.id}`),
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
    debouncedSearch.trim() || warehouseFilter || typeFilter || userFilter || dateFrom || dateTo,
  );
  const emptyState = hasActiveQuery ? (
    <EmptyState
      title="No Matching Movements"
      description="Try adjusting your search or filters."
      action={
        <Button variant="outline" onClick={handleReset}>
          Reset Filters
        </Button>
      }
    />
  ) : (
    <EmptyState
      title="No Stock Movements"
      description="Stock movements will appear here as inventory changes are recorded."
    />
  );

  usePageHeader("Stock Movements", "Full audit trail of every inventory change.");
  useSeo(
    "Stock Movements",
    "Track every incoming and outgoing stock movement across all warehouses.",
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Movements" value={String(summary?.totalMovements ?? 0)} />
        <StatCard label="Incoming Stock" value={String(summary?.incomingStock ?? 0)} />
        <StatCard label="Outgoing Stock" value={String(summary?.outgoingStock ?? 0)} />
        <StatCard label="Today's Movements" value={String(summary?.todaysMovements ?? 0)} />
      </div>

      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <PageToolbar
          className="flex-1"
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search by product, SKU, barcode, or reference..."
          onOpenFilters={() => setFiltersOpen(true)}
          activeFilterCount={countActiveFilters(filterValues)}
          onReset={handleReset}
          onExport={() => exportToCsv(rows)}
        />
        <DateRangePicker
          value={dateRange}
          onChange={(range) => {
            setDateRange(range);
            setPage(1);
          }}
          onReset={() => {
            setDateRange({ from: null, to: null });
            setPage(1);
          }}
        />
      </div>

      <FilterDrawer
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filter Movements"
        description="Narrow down movements by warehouse, type, and user."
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

      <DataTable<StockMovementItem>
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

export default function StockMovementsPage() {
  return (
    <Suspense fallback={null}>
      <StockMovementsContent />
    </Suspense>
  );
}
