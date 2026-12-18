"use client";

import { useCan } from "@/hooks/use-can";
import { Can } from "@/components/common/can";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Plus, Eye, Pencil, Copy, Printer, Download, Send, Ban, CheckCircle } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useDebounce } from "@/hooks/use-debounce";
import { useCurrencyFormat } from "@/hooks/general";
import { useCustomers } from "@/hooks/customers";
import { useWarehouseOptions } from "@/hooks/warehouses";
import {
  useSalesOrders,
  useCreateSalesOrder,
  useCancelSalesOrder,
  useConfirmSalesOrder,
  usePrintSalesOrder,
  useDownloadSalesOrderPdf,
  fetchSalesOrder,
  toDuplicateSalesOrderPayload,
  useSalesOrderSummary,
} from "@/hooks/sales-orders";
import { PageToolbar } from "@/components/common/page-toolbar";
import { DataTable } from "@/components/common/data-table";
import type { Column } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { ActionMenu } from "@/components/common/action-menu";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FilterDrawer, countActiveFilters } from "@/components/common/filter-drawer";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { StatCard } from "@/components/common/stat-card";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { SoStatusBadge, SO_STATUS_OPTIONS, SoSendDialog } from "@/components/sales/sales-orders";
import type { SalesOrder, SalesOrderStatus } from "@/types/sales-order";

const DEFAULT_PAGE_SIZE = 50;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORT_FIELDS = ["sonumber", "orderdate", "total", "updatedat"] as const;
type SortField = (typeof SORT_FIELDS)[number];
const DEFAULT_SORT: SortField = "updatedat";

function exportToCsv(rows: SalesOrder[]) {
  const header = [
    "SO Number",
    "Customer",
    "Warehouse",
    "Order Date",
    "Expected Delivery",
    "Total",
    "Status",
    "Sales Person",
    "Updated At",
  ];
  const body = rows.map((so) => [
    so.soNumber,
    so.customerName,
    so.warehouseName,
    so.orderDate,
    so.expectedDeliveryDate ?? "",
    String(so.total),
    so.status,
    so.salesPerson ?? "",
    so.updatedAt,
  ]);
  const csv = [header, ...body]
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "sales-orders.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}

function SalesOrdersPageContent() {
  const { can } = useCan();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currency = useCurrencyFormat();

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [filterValues, setFilterValues] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    const customer = searchParams.get("customer");
    if (customer) initial.customer = [customer];
    const warehouse = searchParams.get("warehouse");
    if (warehouse) initial.warehouse = [warehouse];
    const status = searchParams.get("status");
    if (status) initial.status = [status];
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
    searchParams.get("order") === "asc" ? "asc" : "desc",
  );
  const [page, setPage] = useState(() => parsePositiveInt(searchParams.get("page"), 1));
  const [limit, setLimit] = useState(() =>
    parsePositiveInt(searchParams.get("limit"), DEFAULT_PAGE_SIZE),
  );
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const [cancelTarget, setCancelTarget] = useState<SalesOrder | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<SalesOrder | null>(null);
  const [sendTarget, setSendTarget] = useState<SalesOrder | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search);
  const customerFilter = filterValues.customer?.[0] ?? "";
  const warehouseFilter = filterValues.warehouse?.[0] ?? "";
  const statusFilter = filterValues.status?.[0] ?? "";

  const { data, isLoading } = useSalesOrders({
    page,
    limit,
    search: debouncedSearch.trim() || undefined,
    customerId: customerFilter || undefined,
    warehouseId: warehouseFilter || undefined,
    status: (statusFilter as SalesOrderStatus) || undefined,
    sortby: sortBy,
    order,
  });
  const rows = data?.data ?? [];
  const total = data?.meta?.total ?? 0;

  const { data: summary } = useSalesOrderSummary();

  const { data: customersPage } = useCustomers({
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const { data: warehouses = [] } = useWarehouseOptions();
  const customerOptions = (customersPage?.data ?? []).map((c) => ({ label: c.name, value: c.id }));
  const warehouseOptions = warehouses.map((w) => ({ label: w.name, value: w.id }));

  const createSalesOrder = useCreateSalesOrder();
  const cancelSalesOrder = useCancelSalesOrder();
  const confirmSalesOrder = useConfirmSalesOrder();
  const printSalesOrder = usePrintSalesOrder();
  const downloadSalesOrderPdf = useDownloadSalesOrderPdf();

  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (customerFilter) params.set("customer", customerFilter);
      if (warehouseFilter) params.set("warehouse", warehouseFilter);
      if (statusFilter) params.set("status", statusFilter);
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
    customerFilter,
    warehouseFilter,
    statusFilter,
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
    setSortBy(DEFAULT_SORT);
    setOrder("desc");
    setPage(1);
  };

  const handleDuplicate = async (so: SalesOrder) => {
    setDuplicatingId(so.id);
    try {
      const full = so.items.length > 0 ? so : await fetchSalesOrder(so.id);
      const created = await createSalesOrder.mutateAsync(toDuplicateSalesOrderPayload(full));
      toast.success({
        title: "Sales Order Duplicated",
        description: `A draft copy of "${so.soNumber}" has been created.`,
      });
      router.push(`/dashboard/sales/orders/${created.id}/edit`);
    } catch (error) {
      toast.error({
        title: "Could Not Duplicate Sales Order",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleDownloadPdf = (so: SalesOrder) => {
    downloadSalesOrderPdf.mutate(
      { id: so.id, soNumber: so.soNumber },
      {
        onError: (error) =>
          toast.error({ title: "Could Not Download PDF", description: error.message }),
      },
    );
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    try {
      await cancelSalesOrder.mutateAsync(cancelTarget.id);
      toast.success({
        title: "Sales Order Cancelled",
        description: `"${cancelTarget.soNumber}" has been cancelled.`,
      });
      setCancelTarget(null);
    } catch (error) {
      toast.error({
        title: "Could Not Cancel Sales Order",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const handleConfirm = async () => {
    if (!confirmTarget) return;
    try {
      await confirmSalesOrder.mutateAsync(confirmTarget.id);
      toast.success({
        title: "Sales Order Confirmed",
        description: `"${confirmTarget.soNumber}" has been confirmed.`,
      });
      setConfirmTarget(null);
    } catch (error) {
      toast.error({
        title: "Could Not Confirm Sales Order",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const columns: Column<SalesOrder>[] = [
    {
      id: "sonumber",
      header: "SO Number",
      accessor: (row) => (
        <button
          type="button"
          className="font-medium text-brand-700 hover:underline"
          onClick={() => router.push(`/dashboard/sales/orders/${row.id}`)}
        >
          {row.soNumber}
        </button>
      ),
      sortable: true,
      isPrimary: true,
      minWidth: "170px",
    },
    {
      id: "orderdate",
      header: "Order Date",
      accessor: (row) => <DateTimeCell date={row.orderDate} showTime={false} />,
      sortable: true,
      width: "130px",
    },
    {
      id: "customer",
      header: "Customer",
      accessor: (row) => <span className="text-slate-900">{row.customerName}</span>,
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
      id: "total",
      header: "Grand Total",
      accessor: (row) => (
        <span className="font-medium text-slate-900">{currency.format(row.total)}</span>
      ),
      sortable: true,
      align: "right",
      width: "130px",
    },
    {
      id: "status",
      header: "Status",
      accessor: (row) => <SoStatusBadge status={row.status} />,
      width: "160px",
    },
    {
      id: "salesperson",
      header: "Sales Person",
      accessor: (row) => <span className="text-slate-600">{row.salesPerson || "—"}</span>,
      hideOnMobile: true,
      minWidth: "140px",
    },
    {
      id: "updatedat",
      header: "Updated At",
      accessor: (row) => <DateTimeCell date={row.updatedAt} showTime={false} />,
      sortable: true,
      hideOnMobile: true,
      width: "130px",
    },
    {
      id: "actions",
      header: "",
      accessor: (row) => {
        const isCancelled = row.status === "cancelled";
        const isDelivered = row.status === "delivered";
        const isFinalized = isDelivered || isCancelled;
        const isDraft = row.status === "draft";
        return (
          <div className="flex justify-end">
            <ActionMenu
              items={[
                {
                  id: "view",
                  label: "View",
                  icon: <Eye />,
                  onClick: () => router.push(`/dashboard/sales/orders/${row.id}`),
                },
                {
                  id: "edit",
                  label: "Edit",
                  hidden: !can("sales_orders.edit"),
                  icon: <Pencil />,
                  disabled: isFinalized,
                  onClick: () => router.push(`/dashboard/sales/orders/${row.id}/edit`),
                },
                {
                  id: "duplicate",
                  label: "Duplicate",
                  hidden: !can("sales_orders.create"),
                  icon: <Copy />,
                  disabled: duplicatingId === row.id,
                  onClick: () => handleDuplicate(row),
                },
                {
                  id: "print",
                  label: "Print PDF",
                  icon: <Printer />,
                  onClick: () => printSalesOrder.mutate(row.id),
                },
                {
                  id: "download",
                  label: "Download PDF",
                  icon: <Download />,
                  onClick: () => handleDownloadPdf(row),
                },
                {
                  id: "send",
                  label: "Send",
                  hidden: !can("sales_orders.edit"),
                  icon: <Send />,
                  disabled: isCancelled,
                  onClick: () => setSendTarget(row),
                },
                {
                  id: "confirm",
                  label: "Confirm",
                  hidden: !can("sales_orders.edit"),
                  icon: <CheckCircle />,
                  disabled: !isDraft,
                  separatorBefore: true,
                  onClick: () => setConfirmTarget(row),
                },
                {
                  id: "cancel",
                  label: "Cancel",
                  hidden: !can("sales_orders.edit"),
                  icon: <Ban />,
                  destructive: true,
                  disabled: isFinalized,
                  separatorBefore: false,
                  onClick: () => setCancelTarget(row),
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

  const filterGroups = [
    { id: "status", label: "Status", type: "single" as const, options: SO_STATUS_OPTIONS },
    { id: "customer", label: "Customer", type: "single" as const, options: customerOptions },
    { id: "warehouse", label: "Warehouse", type: "single" as const, options: warehouseOptions },
  ];

  const hasActiveQuery = Boolean(
    debouncedSearch.trim() || customerFilter || warehouseFilter || statusFilter,
  );
  const emptyState = hasActiveQuery ? (
    <EmptyState
      title="No Matching Sales Orders"
      description="Try adjusting your search or filters."
      action={
        <Button variant="outline" onClick={handleReset}>
          Reset Filters
        </Button>
      }
    />
  ) : (
    <EmptyState
      title="No Sales Orders Found"
      description="Create your first sales order to start selling."
      action={
        <Can permission="sales_orders.create">
          <Button
            onClick={() => router.push("/dashboard/sales/orders/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Sales Order
          </Button>
        </Can>
      }
    />
  );

  usePageHeader("Sales Orders", "Create and track sales orders for your customers.");
  useSeo("Sales Orders", "Create and track sales orders for your customers.");

  return (
    <div className="flex flex-col gap-5">
      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total Orders" value={String(summary?.total ?? 0)} />
        <StatCard label="Draft" value={String(summary?.draft ?? 0)} />
        <StatCard label="Confirmed" value={String(summary?.confirmed ?? 0)} />
        <StatCard label="Delivered" value={String(summary?.delivered ?? 0)} />
        <StatCard label="Total Value" value={currency.format(summary?.totalValue ?? 0)} />
      </div>

      <div className="flex items-center justify-end">
        <Can permission="sales_orders.create">
          <Button
            onClick={() => router.push("/dashboard/sales/orders/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Sales Order
          </Button>
        </Can>
      </div>

      <PageToolbar
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search by SO number or customer..."
        onOpenFilters={() => setFiltersOpen(true)}
        activeFilterCount={countActiveFilters(filterValues)}
        onReset={handleReset}
        onExport={() => exportToCsv(rows)}
      />

      <FilterDrawer
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filter Sales Orders"
        description="Narrow down sales orders by status, customer, or warehouse."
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

      <DataTable<SalesOrder>
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        isLoading={isLoading}
        emptyState={emptyState}
        density="compact"
        bodyHeight="560px"
        selectable
        selectedRowIds={selectedRowIds}
        onSelectedRowIdsChange={setSelectedRowIds}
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

      <SoSendDialog
        open={!!sendTarget}
        onOpenChange={(open) => !open && setSendTarget(null)}
        salesOrder={sendTarget}
      />

      <ConfirmDialog
        open={!!confirmTarget}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title="Confirm Sales Order"
        description={`Are you sure you want to confirm "${confirmTarget?.soNumber}"?`}
        confirmLabel="Confirm Order"
        loading={confirmSalesOrder.isPending}
        onConfirm={handleConfirm}
      />

      <ConfirmDialog
        open={!!cancelTarget}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        title="Cancel Sales Order"
        description={`Are you sure you want to cancel "${cancelTarget?.soNumber}"?`}
        warning="Cancelled sales orders can no longer be edited or sent."
        variant="destructive"
        confirmLabel="Cancel Order"
        loading={cancelSalesOrder.isPending}
        onConfirm={handleCancel}
      />
    </div>
  );
}

export default function SalesOrdersPage() {
  return (
    <Suspense fallback={null}>
      <SalesOrdersPageContent />
    </Suspense>
  );
}
