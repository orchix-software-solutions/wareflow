"use client";

import { useCan } from "@/hooks/use-can";
import { Can } from "@/components/common/can";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Plus, Eye, Pencil, Copy, Printer, Download, Send, Ban } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useDebounce } from "@/hooks/use-debounce";
import { useCurrencyFormat } from "@/hooks/general";
import { useSuppliers } from "@/hooks/suppliers";
import { useWarehouseOptions } from "@/hooks/warehouses";
import {
  usePurchaseOrders,
  useCreatePurchaseOrder,
  useCancelPurchaseOrder,
  usePrintPurchaseOrder,
  useDownloadPurchaseOrderPdf,
  fetchPurchaseOrder,
  toDuplicatePayload,
} from "@/hooks/purchase-orders";
import { PageToolbar } from "@/components/common/page-toolbar";
import { DataTable } from "@/components/common/data-table";
import type { Column } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { ActionMenu } from "@/components/common/action-menu";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FilterDrawer, countActiveFilters } from "@/components/common/filter-drawer";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import {
  PoStatusBadge,
  PO_STATUS_OPTIONS,
  PurchaseOrderSendDialog,
} from "@/components/purchases/purchase-orders";
import type { PurchaseOrder, PurchaseOrderStatus } from "@/types/purchase-order";

const DEFAULT_PAGE_SIZE = 50;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORT_FIELDS = ["ponumber", "orderdate", "total", "updatedat"] as const;
type SortField = (typeof SORT_FIELDS)[number];
const DEFAULT_SORT: SortField = "updatedat";

function exportToCsv(rows: PurchaseOrder[]) {
  const header = [
    "PO Number",
    "Supplier",
    "Warehouse",
    "Order Date",
    "Expected Delivery",
    "Total",
    "Status",
    "Updated At",
  ];
  const body = rows.map((po) => [
    po.poNumber,
    po.supplierName,
    po.warehouseName,
    po.orderDate,
    po.expectedDate ?? "",
    String(po.total),
    po.status,
    po.updatedAt,
  ]);
  const csv = [header, ...body]
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "purchase-orders.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}

function PurchaseOrdersPageContent() {
  const { can } = useCan();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currency = useCurrencyFormat();

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [filterValues, setFilterValues] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    const supplier = searchParams.get("supplier");
    if (supplier) initial.supplier = [supplier];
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
  const [cancelTarget, setCancelTarget] = useState<PurchaseOrder | null>(null);
  const [sendTarget, setSendTarget] = useState<PurchaseOrder | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search);
  const supplierFilter = filterValues.supplier?.[0] ?? "";
  const warehouseFilter = filterValues.warehouse?.[0] ?? "";
  const statusFilter = filterValues.status?.[0] ?? "";

  const { data, isLoading } = usePurchaseOrders({
    page,
    limit,
    search: debouncedSearch.trim() || undefined,
    supplierId: supplierFilter || undefined,
    warehouseId: warehouseFilter || undefined,
    status: (statusFilter as PurchaseOrderStatus) || undefined,
    sortby: sortBy,
    order,
  });
  const rows = data?.data ?? [];
  const total = data?.meta?.total ?? 0;

  const { data: suppliersPage } = useSuppliers({
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const { data: warehouses = [] } = useWarehouseOptions();
  const supplierOptions = (suppliersPage?.data ?? []).map((s) => ({ label: s.name, value: s.id }));
  const warehouseOptions = warehouses.map((w) => ({ label: w.name, value: w.id }));

  const createPurchaseOrder = useCreatePurchaseOrder();
  const cancelPurchaseOrder = useCancelPurchaseOrder();
  const printPurchaseOrder = usePrintPurchaseOrder();
  const downloadPurchaseOrderPdf = useDownloadPurchaseOrderPdf();

  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (supplierFilter) params.set("supplier", supplierFilter);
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
    supplierFilter,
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

  const handleDuplicate = async (po: PurchaseOrder) => {
    setDuplicatingId(po.id);
    try {
      const full = po.items.length > 0 ? po : await fetchPurchaseOrder(po.id);
      const created = await createPurchaseOrder.mutateAsync(toDuplicatePayload(full));
      toast.success({
        title: "Purchase Order Duplicated",
        description: `A draft copy of "${po.poNumber}" has been created.`,
      });
      router.push(`/dashboard/purchases/purchase-orders/${created.id}/edit`);
    } catch (error) {
      toast.error({
        title: "Could Not Duplicate Purchase Order",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleDownloadPdf = (po: PurchaseOrder) => {
    downloadPurchaseOrderPdf.mutate(
      { id: po.id, poNumber: po.poNumber },
      {
        onError: (error) =>
          toast.error({ title: "Could Not Download PDF", description: error.message }),
      },
    );
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    try {
      await cancelPurchaseOrder.mutateAsync(cancelTarget.id);
      toast.success({
        title: "Purchase Order Cancelled",
        description: `"${cancelTarget.poNumber}" has been cancelled.`,
      });
      setCancelTarget(null);
    } catch (error) {
      toast.error({
        title: "Could Not Cancel Purchase Order",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const columns: Column<PurchaseOrder>[] = [
    {
      id: "ponumber",
      header: "PO Number",
      accessor: (row) => <span className="font-medium text-brand-700">{row.poNumber}</span>,
      sortable: true,
      isPrimary: true,
      minWidth: "170px",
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
      id: "orderdate",
      header: "Order Date",
      accessor: (row) => <DateTimeCell date={row.orderDate} showTime={false} />,
      sortable: true,
      width: "130px",
    },
    {
      id: "expected",
      header: "Expected Delivery",
      accessor: (row) =>
        row.expectedDate ? (
          <DateTimeCell date={row.expectedDate} showTime={false} />
        ) : (
          <span className="text-slate-400">—</span>
        ),
      hideOnMobile: true,
      width: "150px",
    },
    {
      id: "total",
      header: "Total",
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
      accessor: (row) => <PoStatusBadge status={row.status} />,
      width: "150px",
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
        const isFinalized = row.status === "received" || isCancelled;
        return (
          <div className="flex justify-end">
            <ActionMenu
              items={[
                {
                  id: "view",
                  label: "View",
                  icon: <Eye />,
                  onClick: () => router.push(`/dashboard/purchases/purchase-orders/${row.id}`),
                },
                {
                  id: "edit",
                  label: "Edit",
                  hidden: !can("purchase_orders.edit"),
                  icon: <Pencil />,
                  disabled: isFinalized,
                  onClick: () => router.push(`/dashboard/purchases/purchase-orders/${row.id}/edit`),
                },
                {
                  id: "duplicate",
                  label: "Duplicate",
                  hidden: !can("purchase_orders.create"),
                  icon: <Copy />,
                  disabled: duplicatingId === row.id,
                  onClick: () => handleDuplicate(row),
                },
                {
                  id: "send",
                  label: "Send",
                  hidden: !can("purchase_orders.edit"),
                  icon: <Send />,
                  disabled: isCancelled,
                  onClick: () => setSendTarget(row),
                },
                {
                  id: "print",
                  label: "Print PDF",
                  icon: <Printer />,
                  onClick: () => printPurchaseOrder.mutate(row.id),
                },
                {
                  id: "download",
                  label: "Download PDF",
                  icon: <Download />,
                  onClick: () => handleDownloadPdf(row),
                },
                {
                  id: "cancel",
                  label: "Cancel",
                  hidden: !can("purchase_orders.edit"),
                  icon: <Ban />,
                  destructive: true,
                  disabled: isFinalized,
                  separatorBefore: true,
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
    { id: "supplier", label: "Supplier", type: "single" as const, options: supplierOptions },
    { id: "warehouse", label: "Warehouse", type: "single" as const, options: warehouseOptions },
    { id: "status", label: "Status", type: "single" as const, options: PO_STATUS_OPTIONS },
  ];

  const hasActiveQuery = Boolean(
    debouncedSearch.trim() || supplierFilter || warehouseFilter || statusFilter,
  );
  const emptyState = hasActiveQuery ? (
    <EmptyState
      title="No Matching Purchase Orders"
      description="Try adjusting your search or filters."
      action={
        <Button variant="outline" onClick={handleReset}>
          Reset Filters
        </Button>
      }
    />
  ) : (
    <EmptyState
      title="No Purchase Orders Found"
      description="Create your first purchase order to start procuring stock."
      action={
        <Can permission="purchase_orders.create">
          <Button
            onClick={() => router.push("/dashboard/purchases/purchase-orders/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Purchase Order
          </Button>
        </Can>
      }
    />
  );

  usePageHeader("Purchase Orders", "Create and track procurement orders with your suppliers.");
  useSeo("Purchase Orders", "Create and track procurement orders with your suppliers.");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-end">
        <Can permission="purchase_orders.create">
          <Button
            onClick={() => router.push("/dashboard/purchases/purchase-orders/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Purchase Order
          </Button>
        </Can>
      </div>

      <PageToolbar
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search by PO number or supplier..."
        onOpenFilters={() => setFiltersOpen(true)}
        activeFilterCount={countActiveFilters(filterValues)}
        onReset={handleReset}
        onExport={() => exportToCsv(rows)}
      />

      <FilterDrawer
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filter Purchase Orders"
        description="Narrow down purchase orders by supplier, warehouse, or status."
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

      <DataTable<PurchaseOrder>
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

      <PurchaseOrderSendDialog
        open={!!sendTarget}
        onOpenChange={(open) => !open && setSendTarget(null)}
        purchaseOrder={sendTarget}
      />

      <ConfirmDialog
        open={!!cancelTarget}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        title="Cancel Purchase Order"
        description={`Are you sure you want to cancel "${cancelTarget?.poNumber}"?`}
        warning="Cancelled purchase orders can no longer be edited or sent."
        variant="destructive"
        confirmLabel="Cancel Order"
        loading={cancelPurchaseOrder.isPending}
        onConfirm={handleCancel}
      />
    </div>
  );
}

export default function PurchaseOrdersPage() {
  return (
    <Suspense fallback={null}>
      <PurchaseOrdersPageContent />
    </Suspense>
  );
}
