"use client";

import { Can } from "@/components/common/can";
import { useCan } from "@/hooks/use-can";
import { Suspense, useState, useRef, useEffect, useMemo } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Plus, Eye, Pencil, Trash2, Zap } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useDebounce } from "@/hooks/use-debounce";
import { useWebhooks, useWebhookEvents, useDeleteWebhook } from "@/hooks/webhooks";
import { PageToolbar } from "@/components/common/page-toolbar";
import { DataTable } from "@/components/common/data-table";
import type { Column } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { ActionMenu } from "@/components/common/action-menu";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FilterDrawer, countActiveFilters } from "@/components/common/filter-drawer";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { CopyButton } from "@/components/common/copy-button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import type { Webhook, WebhookStatus } from "@/types/webhook";
import { cn } from "@/lib/utils";

const DEFAULT_PAGE_SIZE = 50;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORT_FIELDS = ["name", "status", "lastdelivery", "updatedat"] as const;
type SortField = (typeof SORT_FIELDS)[number];
const DEFAULT_SORT: SortField = "updatedat";

const METHOD_STYLES: Record<string, { bg: string; text: string }> = {
  POST: { bg: "bg-blue-50", text: "text-blue-700" },
  PUT: { bg: "bg-amber-50", text: "text-amber-700" },
  PATCH: { bg: "bg-purple-50", text: "text-purple-700" },
};

function MethodBadge({ method }: { method: string }) {
  const style = METHOD_STYLES[method] ?? { bg: "bg-slate-100", text: "text-slate-600" };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.04em]",
        style.bg,
        style.text,
      )}
    >
      {method}
    </span>
  );
}

function EventsCell({ events, labels }: { events: string[]; labels: Map<string, string> }) {
  const count = events.length;
  if (count === 0) return <span className="text-slate-400">—</span>;
  const firstName = labels.get(events[0]!) ?? events[0]!;
  return (
    <div className="flex items-center gap-1.5">
      <span className="max-w-[120px] truncate text-[13px] text-slate-700">{firstName}</span>
      {count > 1 && (
        <span className="inline-flex items-center rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500">
          +{count - 1}
        </span>
      )}
    </div>
  );
}

function exportToCsv(rows: Webhook[]) {
  const header = ["Name", "URL", "Events", "Method", "Status", "Last Delivery", "Updated At"];
  const body = rows.map((w) => [
    w.name,
    w.url,
    w.events.join("; "),
    w.method,
    w.status,
    w.lastDelivery ?? "",
    w.updatedAt,
  ]);
  const csv = [header, ...body]
    .map((row) => row.map((v) => `"${v.replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "webhooks.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}

function WebhooksPageContent() {
  const { can } = useCan();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [filterValues, setFilterValues] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    const status = searchParams.get("status");
    const event = searchParams.get("event");
    if (status) initial.status = [status];
    if (event) initial.event = event.split(",");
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
  const [deleteTarget, setDeleteTarget] = useState<Webhook | null>(null);

  const debouncedSearch = useDebounce(search);
  const statusFilter = filterValues.status?.[0] ?? "";
  const eventFilter = useMemo(() => filterValues.event ?? [], [filterValues.event]);

  const { data: events = [] } = useWebhookEvents();
  const eventLabels = useMemo(() => new Map(events.map((e) => [e.id, e.label])), [events]);
  const deleteWebhook = useDeleteWebhook();

  const { data, isLoading } = useWebhooks({
    page,
    limit,
    search: debouncedSearch.trim() || undefined,
    status: (statusFilter as WebhookStatus) || undefined,
    events: eventFilter.length > 0 ? eventFilter : undefined,
    sortby: sortBy,
    order,
  });

  const rows = data?.data ?? [];
  const total = data?.meta?.total ?? 0;

  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter) params.set("status", statusFilter);
      if (eventFilter.length > 0) params.set("event", eventFilter.join(","));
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
  }, [search, statusFilter, eventFilter, page, limit, sortBy, order, pathname, router]);

  const filterGroups = useMemo(
    () => [
      {
        id: "status",
        label: "Status",
        type: "single" as const,
        options: [
          { label: "Active", value: "active" },
          { label: "Inactive", value: "inactive" },
        ],
      },
      {
        id: "event",
        label: "Event",
        type: "multi" as const,
        options: events.map((e) => ({ label: e.label, value: e.id })),
      },
    ],
    [events],
  );

  const handleReset = () => {
    setSearch("");
    setFilterValues({});
    setSortBy(DEFAULT_SORT);
    setOrder("desc");
    setPage(1);
    setLimit(DEFAULT_PAGE_SIZE);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    try {
      await deleteWebhook.mutateAsync(target.id);
      toast.success({
        title: "Webhook Deleted",
        description: `"${target.name}" has been removed.`,
      });
      setDeleteTarget(null);
    } catch (error) {
      toast.error({
        title: "Could Not Delete Webhook",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const columns: Column<Webhook>[] = [
    {
      id: "name",
      header: "Name",
      accessor: (row) => (
        <button
          type="button"
          onClick={() => router.push(`/dashboard/settings/webhooks/${row.id}`)}
          className="font-medium text-slate-900 hover:text-brand-600 hover:underline"
        >
          {row.name}
        </button>
      ),
      sortable: true,
      isPrimary: true,
      width: "220px",
      minWidth: "220px",
    },
    {
      id: "url",
      header: "URL",
      accessor: (row) => (
        <div className="flex items-center gap-1.5">
          <span className="max-w-[220px] truncate text-[13px] text-slate-600" title={row.url}>
            {row.url}
          </span>
          <CopyButton text={row.url} label="Copy URL" />
        </div>
      ),
      width: "280px",
      minWidth: "280px",
    },
    {
      id: "events",
      header: "Events",
      accessor: (row) => <EventsCell events={row.events} labels={eventLabels} />,
      width: "160px",
    },
    {
      id: "method",
      header: "Method",
      accessor: (row) => <MethodBadge method={row.method} />,
      width: "80px",
    },
    {
      id: "status",
      header: "Status",
      accessor: (row) => <StatusBadge status={row.status} />,
      sortable: true,
      width: "110px",
    },
    {
      id: "lastdelivery",
      header: "Last Delivery",
      accessor: (row) =>
        row.lastDelivery ? (
          <DateTimeCell date={row.lastDelivery} showTime showRelative />
        ) : (
          <span className="text-slate-400">Never</span>
        ),
      sortable: true,
      hideOnMobile: true,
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
      accessor: (row) => (
        <div className="flex justify-end">
          <ActionMenu
            items={[
              {
                id: "view",
                label: "View",
                icon: <Eye />,
                onClick: () => router.push(`/dashboard/settings/webhooks/${row.id}`),
              },
              {
                id: "edit",
                label: "Edit",
                hidden: !can("settings.edit"),
                icon: <Pencil />,
                onClick: () => router.push(`/dashboard/settings/webhooks/${row.id}/edit`),
              },
              {
                id: "delete",
                label: "Delete",
                hidden: !can("settings.edit"),
                icon: <Trash2 />,
                destructive: true,
                separatorBefore: true,
                onClick: () => setDeleteTarget(row),
              },
            ]}
          />
        </div>
      ),
      align: "right",
      width: "60px",
    },
  ];

  const hasActiveQuery = Boolean(debouncedSearch.trim() || statusFilter || eventFilter.length > 0);

  const emptyState = hasActiveQuery ? (
    <EmptyState
      title="No Matching Webhooks"
      description="Try adjusting your search or filters."
      action={
        <Button variant="outline" onClick={handleReset}>
          Reset Filters
        </Button>
      }
    />
  ) : (
    <EmptyState
      icon={<Zap className="h-12 w-12" />}
      title="No Webhooks Yet"
      description="Create your first webhook to start receiving real-time event notifications."
      action={
        <Can permission="settings.edit">
          <Button
            onClick={() => router.push("/dashboard/settings/webhooks/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Webhook
          </Button>
        </Can>
      }
    />
  );

  usePageHeader("Webhooks", "Send real-time event data to external endpoints.");
  useSeo(
    "Webhooks",
    "Configure webhook endpoints to receive real-time event notifications from WareFlow in your external systems.",
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-end">
        <Can permission="settings.edit">
          <Button
            onClick={() => router.push("/dashboard/settings/webhooks/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Webhook
          </Button>
        </Can>
      </div>

      <PageToolbar
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search webhooks..."
        onOpenFilters={() => setFiltersOpen(true)}
        activeFilterCount={countActiveFilters(filterValues)}
        onReset={handleReset}
        onExport={() => exportToCsv(rows)}
      />

      <FilterDrawer
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filter Webhooks"
        description="Narrow down webhooks by status or subscribed event."
        groups={filterGroups}
        values={filterValues}
        onChange={(v) => {
          setFilterValues(v);
          setPage(1);
        }}
        onReset={() => {
          setFilterValues({});
          setPage(1);
        }}
      />

      <DataTable<Webhook>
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
        title="Delete Webhook"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        warning="Any services relying on this webhook will stop receiving events."
        variant="destructive"
        confirmLabel="Delete"
        loading={deleteWebhook.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function WebhooksPage() {
  return (
    <Suspense fallback={null}>
      <WebhooksPageContent />
    </Suspense>
  );
}
