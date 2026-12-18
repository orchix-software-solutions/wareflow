"use client";

import { Can } from "@/components/common/can";
import { useCan } from "@/hooks/use-can";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Plus, Eye, Pencil, Printer, Download, Trash2 } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useDebounce } from "@/hooks/use-debounce";
import { useWarehouseOptions } from "@/hooks/warehouses";
import {
  useGoodsReceipts,
  useDeleteGoodsReceipt,
  usePrintGoodsReceipt,
  useDownloadGoodsReceiptPdf,
} from "@/hooks/goods-received";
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
import { GrStatusBadge, GR_STATUS_OPTIONS } from "@/components/purchases/goods-received";
import type { GoodsReceipt, GoodsReceiptStatus } from "@/types/goods-receipt";

const DEFAULT_PAGE_SIZE = 50;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORT_FIELDS = ["grnumber", "receiveddate", "updatedat"] as const;
type SortField = (typeof SORT_FIELDS)[number];
const DEFAULT_SORT: SortField = "updatedat";

function parsePositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}

function GoodsReceivedPageContent() {
  const { can } = useCan();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [filterValues, setFilterValues] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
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
  const [deleteTarget, setDeleteTarget] = useState<GoodsReceipt | null>(null);

  const debouncedSearch = useDebounce(search);
  const warehouseFilter = filterValues.warehouse?.[0] ?? "";
  const statusFilter = filterValues.status?.[0] ?? "";

  const { data, isLoading } = useGoodsReceipts({
    page,
    limit,
    search: debouncedSearch.trim() || undefined,
    warehouseId: warehouseFilter || undefined,
    status: (statusFilter as GoodsReceiptStatus) || undefined,
    sortby: sortBy,
    order,
  });
  const rows = data?.data ?? [];
  const total = data?.meta?.total ?? 0;

  const { data: warehouses = [] } = useWarehouseOptions();
  const warehouseOptions = warehouses.map((w) => ({ label: w.name, value: w.id }));

  const deleteGoodsReceipt = useDeleteGoodsReceipt();
  const printGoodsReceipt = usePrintGoodsReceipt();
  const downloadGoodsReceiptPdf = useDownloadGoodsReceiptPdf();

  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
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
  }, [search, warehouseFilter, statusFilter, page, limit, sortBy, order, pathname, router]);

  const handleReset = () => {
    setSearch("");
    setFilterValues({});
    setSortBy(DEFAULT_SORT);
    setOrder("desc");
    setPage(1);
  };

  const handleDownloadPdf = (gr: GoodsReceipt) => {
    downloadGoodsReceiptPdf.mutate(
      { id: gr.id, grNumber: gr.grNumber },
      {
        onError: (error) =>
          toast.error({ title: "Could Not Download PDF", description: error.message }),
      },
    );
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteGoodsReceipt.mutateAsync(deleteTarget.id);
      toast.success({
        title: "Goods Receipt Deleted",
        description: `"${deleteTarget.grNumber}" has been deleted.`,
      });
      setDeleteTarget(null);
    } catch (error) {
      toast.error({
        title: "Could Not Delete Goods Receipt",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const columns: Column<GoodsReceipt>[] = [
    {
      id: "grnumber",
      header: "GR Number",
      accessor: (row) => (
        <span
          className="font-medium text-brand-700 cursor-pointer hover:underline"
          onClick={() => router.push(`/dashboard/purchases/goods-received/${row.id}`)}
        >
          {row.grNumber}
        </span>
      ),
      sortable: true,
      isPrimary: true,
      minWidth: "170px",
    },
    {
      id: "ponumber",
      header: "PO Number",
      accessor: (row) => <span className="text-slate-900">{row.poNumber}</span>,
      minWidth: "150px",
    },
    {
      id: "supplier",
      header: "Supplier",
      accessor: (row) => <span className="text-slate-600">{row.supplierName}</span>,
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
      id: "receiveddate",
      header: "Received Date",
      accessor: (row) => <DateTimeCell date={row.receivedDate} showTime={false} />,
      sortable: true,
      width: "140px",
    },
    {
      id: "status",
      header: "Status",
      accessor: (row) => <GrStatusBadge status={row.status} />,
      width: "130px",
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
        const isConfirmed = row.status === "confirmed";
        return (
          <div className="flex justify-end">
            <ActionMenu
              items={[
                {
                  id: "view",
                  label: "View",
                  icon: <Eye />,
                  onClick: () => router.push(`/dashboard/purchases/goods-received/${row.id}`),
                },
                {
                  id: "edit",
                  label: "Edit",
                  hidden: !can("goods_received.edit"),
                  icon: <Pencil />,
                  disabled: isConfirmed,
                  onClick: () => router.push(`/dashboard/purchases/goods-received/${row.id}/edit`),
                },
                {
                  id: "print",
                  label: "Print PDF",
                  icon: <Printer />,
                  onClick: () => printGoodsReceipt.mutate(row.id),
                },
                {
                  id: "download",
                  label: "Download PDF",
                  icon: <Download />,
                  onClick: () => handleDownloadPdf(row),
                },
                {
                  id: "delete",
                  label: "Delete",
                  hidden: !can("goods_received.delete"),
                  icon: <Trash2 />,
                  destructive: true,
                  disabled: isConfirmed,
                  separatorBefore: true,
                  onClick: () => setDeleteTarget(row),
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
    { id: "warehouse", label: "Warehouse", type: "single" as const, options: warehouseOptions },
    { id: "status", label: "Status", type: "single" as const, options: GR_STATUS_OPTIONS },
  ];

  const hasActiveQuery = Boolean(debouncedSearch.trim() || warehouseFilter || statusFilter);
  const emptyState = hasActiveQuery ? (
    <EmptyState
      title="No Matching Goods Receipts"
      description="Try adjusting your search or filters."
      action={
        <Button variant="outline" onClick={handleReset}>
          Reset Filters
        </Button>
      }
    />
  ) : (
    <EmptyState
      title="No Goods Receipts Found"
      description="Create your first goods receipt to track stock received against purchase orders."
      action={
        <Can permission="goods_received.create">
          <Button
            onClick={() => router.push("/dashboard/purchases/goods-received/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            New Goods Receipt
          </Button>
        </Can>
      }
    />
  );

  usePageHeader("Goods Received", "Track goods received against purchase orders.");
  useSeo("Goods Received", "Track goods received against purchase orders.");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-end">
        <Can permission="goods_received.create">
          <Button
            onClick={() => router.push("/dashboard/purchases/goods-received/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            New Goods Receipt
          </Button>
        </Can>
      </div>

      <PageToolbar
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search by GR number or supplier..."
        onOpenFilters={() => setFiltersOpen(true)}
        activeFilterCount={countActiveFilters(filterValues)}
        onReset={handleReset}
      />

      <FilterDrawer
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filter Goods Receipts"
        description="Narrow down goods receipts by warehouse or status."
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

      <DataTable<GoodsReceipt>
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

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Goods Receipt"
        description={`Are you sure you want to delete "${deleteTarget?.grNumber}"?`}
        warning="This action cannot be undone."
        variant="destructive"
        confirmLabel="Delete"
        loading={deleteGoodsReceipt.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function GoodsReceivedPage() {
  return (
    <Suspense fallback={null}>
      <GoodsReceivedPageContent />
    </Suspense>
  );
}
