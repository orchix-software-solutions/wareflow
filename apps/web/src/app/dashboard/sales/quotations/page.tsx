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
import { useCustomers } from "@/hooks/customers";
import {
  useQuotations,
  useDuplicateQuotation,
  useCancelQuotation,
  usePrintQuotation,
  useDownloadQuotationPdf,
} from "@/hooks/quotations";
import { StatCard } from "@/components/common/stat-card";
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
  QuotationStatusBadge,
  QUOTATION_STATUS_OPTIONS,
  QuotationSendDialog,
} from "@/components/sales/quotations";
import type { Quotation, QuotationStatus } from "@/types/quotation";

const DEFAULT_PAGE_SIZE = 50;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORT_FIELDS = ["quotationnumber", "issuedate", "expirydate", "total", "updatedat"] as const;
type SortField = (typeof SORT_FIELDS)[number];
const DEFAULT_SORT: SortField = "updatedat";

const TERMINAL_STATUSES: QuotationStatus[] = ["accepted", "rejected", "expired", "cancelled"];

function parsePositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}

function QuotationsPageContent() {
  const { can } = useCan();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currency = useCurrencyFormat();

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [filterValues, setFilterValues] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    const status = searchParams.get("status");
    if (status) initial.status = [status];
    const customer = searchParams.get("customer");
    if (customer) initial.customer = [customer];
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
  const [cancelTarget, setCancelTarget] = useState<Quotation | null>(null);
  const [sendTarget, setSendTarget] = useState<Quotation | null>(null);

  const debouncedSearch = useDebounce(search);
  const statusFilter = filterValues.status?.[0] ?? "";
  const customerFilter = filterValues.customer?.[0] ?? "";

  const { data, isLoading } = useQuotations({
    page,
    limit,
    search: debouncedSearch.trim() || undefined,
    status: (statusFilter as QuotationStatus) || undefined,
    customerId: customerFilter || undefined,
    sortby: sortBy,
    order,
  });

  const rows = data?.data ?? [];
  const total = data?.meta?.total ?? 0;
  const summary = data?.summary;

  const { data: customersPage } = useCustomers({
    limit: 200,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const customerOptions = (customersPage?.data ?? []).map((c) => ({ label: c.name, value: c.id }));

  const duplicateQuotation = useDuplicateQuotation();
  const cancelQuotation = useCancelQuotation();
  const printQuotation = usePrintQuotation();
  const downloadQuotationPdf = useDownloadQuotationPdf();

  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter) params.set("status", statusFilter);
      if (customerFilter) params.set("customer", customerFilter);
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
  }, [search, statusFilter, customerFilter, page, limit, sortBy, order, pathname, router]);

  const handleReset = () => {
    setSearch("");
    setFilterValues({});
    setSortBy(DEFAULT_SORT);
    setOrder("desc");
    setPage(1);
  };

  const handleDuplicate = async (quotation: Quotation) => {
    try {
      const created = await duplicateQuotation.mutateAsync(quotation.id);
      toast.success({
        title: "Quotation Duplicated",
        description: `A draft copy of "${quotation.quotationNumber}" has been created.`,
      });
      router.push(`/dashboard/sales/quotations/${created.id}/edit`);
    } catch (error) {
      toast.error({
        title: "Could Not Duplicate Quotation",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const handleDownloadPdf = (quotation: Quotation) => {
    downloadQuotationPdf.mutate(
      { id: quotation.id, quotationNumber: quotation.quotationNumber },
      {
        onError: (error) =>
          toast.error({ title: "Could Not Download PDF", description: error.message }),
      },
    );
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    try {
      await cancelQuotation.mutateAsync(cancelTarget.id);
      toast.success({
        title: "Quotation Cancelled",
        description: `"${cancelTarget.quotationNumber}" has been cancelled.`,
      });
      setCancelTarget(null);
    } catch (error) {
      toast.error({
        title: "Could Not Cancel Quotation",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const columns: Column<Quotation>[] = [
    {
      id: "quotationnumber",
      header: "Quotation No",
      accessor: (row) => (
        <button
          className="font-medium text-brand-700 hover:underline"
          onClick={() => router.push(`/dashboard/sales/quotations/${row.id}`)}
        >
          {row.quotationNumber}
        </button>
      ),
      sortable: true,
      isPrimary: true,
      minWidth: "160px",
    },
    {
      id: "customer",
      header: "Customer",
      accessor: (row) => <span className="text-slate-900">{row.customerName}</span>,
      minWidth: "150px",
    },
    {
      id: "salesperson",
      header: "Sales Person",
      accessor: (row) =>
        row.salesPersonName ? (
          <span className="text-slate-600">{row.salesPersonName}</span>
        ) : (
          <span className="text-slate-400">—</span>
        ),
      hideOnMobile: true,
      minWidth: "140px",
    },
    {
      id: "issuedate",
      header: "Issue Date",
      accessor: (row) => <DateTimeCell date={row.issueDate} showTime={false} />,
      sortable: true,
      width: "120px",
    },
    {
      id: "expirydate",
      header: "Expiry Date",
      accessor: (row) =>
        row.expiryDate ? (
          <DateTimeCell date={row.expiryDate} showTime={false} />
        ) : (
          <span className="text-slate-400">—</span>
        ),
      sortable: true,
      hideOnMobile: true,
      width: "120px",
    },
    {
      id: "total",
      header: "Total",
      accessor: (row) => (
        <span className="font-medium text-slate-900">{currency.format(row.total)}</span>
      ),
      sortable: true,
      align: "right",
      width: "120px",
    },
    {
      id: "status",
      header: "Status",
      accessor: (row) => <QuotationStatusBadge status={row.status} />,
      width: "130px",
    },
    {
      id: "updatedat",
      header: "Updated At",
      accessor: (row) => <DateTimeCell date={row.updatedAt} showTime={false} />,
      sortable: true,
      hideOnMobile: true,
      width: "120px",
    },
    {
      id: "actions",
      header: "",
      accessor: (row) => {
        const isTerminal = TERMINAL_STATUSES.includes(row.status);
        const isDraft = row.status === "draft";
        return (
          <div className="flex justify-end">
            <ActionMenu
              items={[
                {
                  id: "view",
                  label: "View",
                  icon: <Eye />,
                  onClick: () => router.push(`/dashboard/sales/quotations/${row.id}`),
                },
                {
                  id: "edit",
                  label: "Edit",
                  hidden: !can("quotations.edit"),
                  icon: <Pencil />,
                  disabled: !isDraft,
                  onClick: () => router.push(`/dashboard/sales/quotations/${row.id}/edit`),
                },
                {
                  id: "duplicate",
                  label: "Duplicate",
                  hidden: !can("quotations.create"),
                  icon: <Copy />,
                  onClick: () => handleDuplicate(row),
                },
                {
                  id: "send",
                  label: "Send",
                  hidden: !can("quotations.edit"),
                  icon: <Send />,
                  disabled: isTerminal,
                  onClick: () => setSendTarget(row),
                },
                {
                  id: "print",
                  label: "Print PDF",
                  icon: <Printer />,
                  onClick: () => printQuotation.mutate(row.id),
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
                  hidden: !can("quotations.edit"),
                  icon: <Ban />,
                  destructive: true,
                  disabled: isTerminal,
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
    { id: "status", label: "Status", type: "single" as const, options: QUOTATION_STATUS_OPTIONS },
    { id: "customer", label: "Customer", type: "single" as const, options: customerOptions },
  ];

  const hasActiveQuery = Boolean(debouncedSearch.trim() || statusFilter || customerFilter);
  const emptyState = hasActiveQuery ? (
    <EmptyState
      title="No Matching Quotations"
      description="Try adjusting your search or filters."
      action={
        <Button variant="outline" onClick={handleReset}>
          Reset Filters
        </Button>
      }
    />
  ) : (
    <EmptyState
      title="No Quotations Found"
      description="Create your first quotation to start sending proposals to customers."
      action={
        <Can permission="quotations.create">
          <Button
            onClick={() => router.push("/dashboard/sales/quotations/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Quotation
          </Button>
        </Can>
      }
    />
  );

  usePageHeader("Quotations", "Create and manage customer quotations.");
  useSeo("Quotations", "Create and manage customer quotations.");

  return (
    <div className="flex flex-col gap-5">
      {summary && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Total Quotations" value={String(summary.totalQuotations)} />
          <StatCard label="Draft" value={String(summary.draft)} />
          <StatCard label="Sent" value={String(summary.sent)} />
          <StatCard label="Accepted" value={String(summary.accepted)} />
        </div>
      )}

      <div className="flex items-center justify-end">
        <Can permission="quotations.create">
          <Button
            onClick={() => router.push("/dashboard/sales/quotations/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Quotation
          </Button>
        </Can>
      </div>

      <PageToolbar
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search by quotation number or customer..."
        onOpenFilters={() => setFiltersOpen(true)}
        activeFilterCount={countActiveFilters(filterValues)}
        onReset={handleReset}
      />

      <FilterDrawer
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filter Quotations"
        description="Narrow down quotations by status or customer."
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

      <DataTable<Quotation>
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

      <QuotationSendDialog
        open={!!sendTarget}
        onOpenChange={(open) => !open && setSendTarget(null)}
        quotation={sendTarget}
      />

      <ConfirmDialog
        open={!!cancelTarget}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        title="Cancel Quotation"
        description={`Are you sure you want to cancel "${cancelTarget?.quotationNumber}"?`}
        warning="Cancelled quotations can no longer be edited or sent."
        variant="destructive"
        confirmLabel="Cancel Quotation"
        loading={cancelQuotation.isPending}
        onConfirm={handleCancel}
      />
    </div>
  );
}

export default function QuotationsPage() {
  return (
    <Suspense fallback={null}>
      <QuotationsPageContent />
    </Suspense>
  );
}
