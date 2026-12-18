"use client";

import { Can } from "@/components/common/can";
import { useCan } from "@/hooks/use-can";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Plus, Eye, Pencil, Copy, Printer, Download } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useDebounce } from "@/hooks/use-debounce";
import { useCurrencyFormat } from "@/hooks/general";
import { useSuppliers } from "@/hooks/suppliers";
import { useWarehouseOptions } from "@/hooks/warehouses";
import {
  usePurchaseReturns,
  useCreatePurchaseReturn,
  usePrintPurchaseReturn,
  useDownloadPurchaseReturnPdf,
  fetchPurchaseReturn,
  toDuplicatePayload,
} from "@/hooks/purchase-returns";
import { PageToolbar } from "@/components/common/page-toolbar";
import { DataTable } from "@/components/common/data-table";
import type { Column } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { ActionMenu } from "@/components/common/action-menu";
import { FilterDrawer, countActiveFilters } from "@/components/common/filter-drawer";
import type { FilterGroup } from "@/components/common/filter-drawer";
import { StatCard } from "@/components/common/stat-card";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { DateRangePicker } from "@/components/common/date-range-picker";
import type { DateRange } from "@/components/common/date-range-picker";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import {
  PurchaseReturnStatusBadge,
  PR_STATUS_OPTIONS,
} from "@/components/purchases/purchase-returns";
import type { PurchaseReturn, PurchaseReturnStatus } from "@/types/purchase-return";

const DEFAULT_PAGE_SIZE = 50;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORT_FIELDS = ["returnnumber", "returndate", "total", "updatedat"] as const;
type SortField = (typeof SORT_FIELDS)[number];
const DEFAULT_SORT: SortField = "updatedat";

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

function exportToCsv(rows: PurchaseReturn[]) {
  const header = [
    "Return Number",
    "Supplier",
    "Warehouse",
    "Return Date",
    "Total",
    "Status",
    "Updated At",
  ];
  const body = rows.map((r) => [
    r.returnNumber,
    r.supplierName,
    r.warehouseName,
    r.returnDate,
    String(r.total),
    r.status,
    r.updatedAt,
  ]);
  const csv = [header, ...body]
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "purchase-returns.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function PurchaseReturnsPageContent() {
  const { can } = useCan();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currency = useCurrencyFormat();

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [filterValues, setFilterValues] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    for (const key of ["supplier", "warehouse", "status"]) {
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
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search);
  const supplierFilter = filterValues.supplier?.[0] ?? "";
  const warehouseFilter = filterValues.warehouse?.[0] ?? "";
  const statusFilter = filterValues.status?.[0] ?? "";
  const dateFrom = dateRange.from ? toDateKey(dateRange.from) : "";
  const dateTo = dateRange.to ? toDateKey(dateRange.to) : "";

  const { data, isLoading } = usePurchaseReturns({
    page,
    limit,
    search: debouncedSearch.trim() || undefined,
    supplierId: supplierFilter || undefined,
    warehouseId: warehouseFilter || undefined,
    status: (statusFilter as PurchaseReturnStatus) || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    sortby: sortBy,
    order,
  });
  const rows = data?.data ?? [];
  const total = data?.meta?.total ?? 0;
  const summary = data?.summary;

  const { data: suppliersPage } = useSuppliers({
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const { data: warehouses = [] } = useWarehouseOptions();
  const supplierOptions = (suppliersPage?.data ?? []).map((s) => ({ label: s.name, value: s.id }));
  const warehouseOptions = warehouses.map((w) => ({ label: w.name, value: w.id }));

  const createPurchaseReturn = useCreatePurchaseReturn();
  const printPurchaseReturn = usePrintPurchaseReturn();
  const downloadPurchaseReturnPdf = useDownloadPurchaseReturnPdf();

  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (supplierFilter) params.set("supplier", supplierFilter);
      if (warehouseFilter) params.set("warehouse", warehouseFilter);
      if (statusFilter) params.set("status", statusFilter);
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
    supplierFilter,
    warehouseFilter,
    statusFilter,
    dateFrom,
    dateTo,
    page,
    limit,
    sortBy,
    order,
    pathname,
    router,
  ]);

  const handleReset = () => {
    setSearch("");
    setFilterValues({});
    setDateRange({ from: null, to: null });
    setSortBy(DEFAULT_SORT);
    setOrder("desc");
    setPage(1);
    setLimit(DEFAULT_PAGE_SIZE);
  };

  const handleDuplicate = async (ret: PurchaseReturn) => {
    setDuplicatingId(ret.id);
    try {
      const full = ret.items.length > 0 ? ret : await fetchPurchaseReturn(ret.id);
      const created = await createPurchaseReturn.mutateAsync(toDuplicatePayload(full));
      toast.success({
        title: "Purchase Return Duplicated",
        description: `A draft copy of "${ret.returnNumber}" has been created.`,
      });
      router.push(`/dashboard/purchases/returns/${created.id}/edit`);
    } catch (error) {
      toast.error({
        title: "Could Not Duplicate Purchase Return",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleDownloadPdf = (ret: PurchaseReturn) => {
    downloadPurchaseReturnPdf.mutate(
      { id: ret.id, returnNumber: ret.returnNumber },
      {
        onError: (error) =>
          toast.error({ title: "Could Not Download PDF", description: error.message }),
      },
    );
  };

  const columns: Column<PurchaseReturn>[] = [
    {
      id: "returnnumber",
      header: "Return Number",
      accessor: (row) => <span className="font-medium text-brand-700">{row.returnNumber}</span>,
      sortable: true,
      isPrimary: true,
      minWidth: "170px",
    },
    {
      id: "returndate",
      header: "Return Date",
      accessor: (row) => <DateTimeCell date={row.returnDate} showTime={false} />,
      sortable: true,
      width: "130px",
    },
    {
      id: "supplier",
      header: "Supplier",
      accessor: (row) => <span className="text-slate-900">{row.supplierName}</span>,
      minWidth: "160px",
    },
    {
      id: "warehouse",
      header: "Warehouse",
      accessor: (row) => <span className="text-slate-600">{row.warehouseName}</span>,
      hideOnMobile: true,
      minWidth: "150px",
    },
    {
      id: "itemcount",
      header: "Total Items",
      accessor: (row) => <span className="text-slate-600">{row.itemCount}</span>,
      align: "right",
      hideOnMobile: true,
      width: "110px",
    },
    {
      id: "total",
      header: "Return Value",
      accessor: (row) => (
        <span className="font-medium text-slate-900">{currency.format(row.total)}</span>
      ),
      sortable: true,
      align: "right",
      width: "140px",
    },
    {
      id: "status",
      header: "Status",
      accessor: (row) => <PurchaseReturnStatusBadge status={row.status} />,
      width: "150px",
    },
    {
      id: "actions",
      header: "",
      accessor: (row) => {
        const isDraft = row.status === "draft";
        return (
          <div className="flex justify-end">
            <ActionMenu
              items={[
                {
                  id: "view",
                  label: "View",
                  icon: <Eye />,
                  onClick: () => router.push(`/dashboard/purchases/returns/${row.id}`),
                },
                {
                  id: "edit",
                  label: "Edit",
                  hidden: !can("purchase_returns.edit"),
                  icon: <Pencil />,
                  disabled: !isDraft,
                  onClick: () => router.push(`/dashboard/purchases/returns/${row.id}/edit`),
                },
                {
                  id: "duplicate",
                  label: "Duplicate",
                  hidden: !can("purchase_returns.create"),
                  icon: <Copy />,
                  disabled: duplicatingId === row.id,
                  onClick: () => handleDuplicate(row),
                },
                {
                  id: "print",
                  label: "Print PDF",
                  icon: <Printer />,
                  onClick: () => printPurchaseReturn.mutate(row.id),
                },
                {
                  id: "download",
                  label: "Download PDF",
                  icon: <Download />,
                  onClick: () => handleDownloadPdf(row),
                },
              ]}
            />
          </div>
        );
      },
      align: "right",
      width: "60px",
    },
  ];

  const filterGroups: FilterGroup[] = [
    { id: "supplier", label: "Supplier", type: "single", options: supplierOptions },
    { id: "warehouse", label: "Warehouse", type: "single", options: warehouseOptions },
    { id: "status", label: "Status", type: "single", options: PR_STATUS_OPTIONS },
  ];

  const hasActiveQuery = Boolean(
    debouncedSearch.trim() ||
    supplierFilter ||
    warehouseFilter ||
    statusFilter ||
    dateFrom ||
    dateTo,
  );
  const emptyState = hasActiveQuery ? (
    <EmptyState
      title="No Matching Purchase Returns"
      description="Try adjusting your search or filters."
      action={
        <Button variant="outline" onClick={handleReset}>
          Reset Filters
        </Button>
      }
    />
  ) : (
    <EmptyState
      title="No Purchase Returns Found"
      description="Create your first purchase return to send goods back to a supplier."
      action={
        <Can permission="purchase_returns.create">
          <Button
            onClick={() => router.push("/dashboard/purchases/returns/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Purchase Return
          </Button>
        </Can>
      }
    />
  );

  usePageHeader("Purchase Returns", "Return previously received goods back to suppliers.");
  useSeo("Purchase Returns", "Return previously received goods back to suppliers.");

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Returns" value={String(summary?.totalReturns ?? 0)} />
        <StatCard label="Completed" value={String(summary?.completedCount ?? 0)} />
        <StatCard label="Draft" value={String(summary?.draftCount ?? 0)} />
        <StatCard
          label="Total Return Value"
          value={currency.format(summary?.totalReturnValue ?? 0)}
        />
      </div>

      <div className="flex items-center justify-end">
        <Can permission="purchase_returns.create">
          <Button
            onClick={() => router.push("/dashboard/purchases/returns/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Purchase Return
          </Button>
        </Can>
      </div>

      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <PageToolbar
          className="flex-1"
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search by return number, supplier, PO, or GR number..."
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
        title="Filter Purchase Returns"
        description="Narrow down returns by supplier, warehouse, or status."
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

      <DataTable<PurchaseReturn>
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

export default function PurchaseReturnsPage() {
  return (
    <Suspense fallback={null}>
      <PurchaseReturnsPageContent />
    </Suspense>
  );
}
