"use client";

import { Can } from "@/components/common/can";
import { useParams, useRouter } from "next/navigation";
import { Pencil, ExternalLink, ShieldCheck, ShieldOff } from "lucide-react";
import { useMemo } from "react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/common/data-table";
import type { Column } from "@/components/common/data-table";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { EmptyState } from "@/components/common/empty-state";
import { CopyButton } from "@/components/common/copy-button";
import { useWebhook, useWebhookEvents } from "@/hooks/webhooks";
import type { WebhookDelivery } from "@/types/webhook";
import { cn } from "@/lib/utils";

const METHOD_STYLES: Record<string, { bg: string; text: string }> = {
  POST: { bg: "bg-blue-50", text: "text-blue-700" },
  PUT: { bg: "bg-amber-50", text: "text-amber-700" },
  PATCH: { bg: "bg-purple-50", text: "text-purple-700" },
};

const DELIVERY_STATUS_CONFIG: Record<
  string,
  { bg: string; dot: string; text: string; label: string }
> = {
  success: {
    bg: "bg-emerald-50",
    dot: "bg-emerald-500",
    text: "text-emerald-700",
    label: "Success",
  },
  failed: { bg: "bg-red-50", dot: "bg-red-500", text: "text-red-700", label: "Failed" },
  pending: { bg: "bg-amber-50", dot: "bg-amber-500", text: "text-amber-700", label: "Pending" },
};

function DeliveryStatusBadge({ status }: { status: string }) {
  const config = DELIVERY_STATUS_CONFIG[status] ?? DELIVERY_STATUS_CONFIG.pending!;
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

function HttpCodeBadge({ code }: { code: number }) {
  const isSuccess = code >= 200 && code < 300;
  const isClientErr = code >= 400 && code < 500;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[12px] font-semibold",
        isSuccess
          ? "bg-emerald-50 text-emerald-700"
          : isClientErr
            ? "bg-amber-50 text-amber-700"
            : "bg-red-50 text-red-700",
      )}
    >
      {code}
    </span>
  );
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-start sm:gap-4">
      <span className="w-36 shrink-0 text-[12px] font-medium uppercase tracking-[0.06em] text-slate-400">
        {label}
      </span>
      <span className="flex-1 text-[14px] text-slate-800">{children}</span>
    </div>
  );
}

export default function WebhookViewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data: webhook, isLoading, isError } = useWebhook(id);
  const { data: events = [] } = useWebhookEvents();
  const eventMap = useMemo(() => new Map(events.map((e) => [e.id, e.label])), [events]);

  usePageHeader(
    webhook?.name ?? "Webhook",
    "View webhook configuration and recent delivery history.",
    undefined,
    [
      { label: "Settings", href: "/dashboard/settings" },
      { label: "Webhooks", href: "/dashboard/settings/webhooks" },
      { label: webhook?.name ?? id },
    ],
  );
  useSeo(webhook?.name ?? "Webhook", "View webhook configuration and recent delivery history.");

  if (isLoading) {
    return <p className="text-[14px] text-slate-500">Loading webhook…</p>;
  }

  if (isError || !webhook) {
    return (
      <EmptyState
        title="Webhook Not Found"
        description="This webhook does not exist or has been deleted."
        action={
          <Button variant="outline" onClick={() => router.push("/dashboard/settings/webhooks")}>
            Back to Webhooks
          </Button>
        }
      />
    );
  }

  const methodStyle = METHOD_STYLES[webhook.method] ?? {
    bg: "bg-slate-100",
    text: "text-slate-600",
  };

  const deliveryColumns: Column<WebhookDelivery>[] = [
    {
      id: "event",
      header: "Event",
      accessor: (row) => (
        <span className="font-medium text-slate-800">{eventMap.get(row.event) ?? row.event}</span>
      ),
      isPrimary: true,
      minWidth: "160px",
    },
    {
      id: "statuscode",
      header: "Status Code",
      accessor: (row) =>
        row.statusCode !== null ? (
          <HttpCodeBadge code={row.statusCode} />
        ) : (
          <span className="text-slate-400">—</span>
        ),
      width: "110px",
    },
    {
      id: "responsetime",
      header: "Response Time",
      accessor: (row) => (
        <span
          className={cn("text-[13px]", row.responseTime > 3000 ? "text-red-600" : "text-slate-600")}
        >
          {row.responseTime >= 1000
            ? `${(row.responseTime / 1000).toFixed(1)}s`
            : `${row.responseTime}ms`}
        </span>
      ),
      align: "right",
      width: "130px",
    },
    {
      id: "deliveredat",
      header: "Delivered At",
      accessor: (row) => <DateTimeCell date={row.deliveredAt} showTime showRelative />,
      width: "140px",
    },
    {
      id: "status",
      header: "Status",
      accessor: (row) => <DeliveryStatusBadge status={row.status} />,
      width: "110px",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Edit button */}
      <div className="flex items-center justify-end">
        <Can permission="settings.edit">
          <Button
            onClick={() => router.push(`/dashboard/settings/webhooks/${webhook.id}/edit`)}
            leftIcon={<Pencil className="h-4 w-4" />}
          >
            Edit Webhook
          </Button>
        </Can>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Main detail card (2 cols) */}
        <div className="flex flex-col gap-5 lg:col-span-2">
          {/* Webhook Details */}
          <Card className="p-6">
            <h2 className="text-[15px] font-semibold text-slate-900">Webhook Details</h2>
            <div className="mt-4 divide-y divide-slate-100">
              <InfoRow label="Name">{webhook.name}</InfoRow>
              <InfoRow label="Endpoint URL">
                <span className="flex items-center gap-1 font-mono text-[13px] break-all">
                  {webhook.url}
                  <CopyButton text={webhook.url} className="ml-2" label="Copy URL" />
                  <a
                    href={webhook.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-0.5 text-slate-400 hover:text-brand-600"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </span>
              </InfoRow>
              {webhook.description && (
                <InfoRow label="Description">
                  <span className="text-slate-600">{webhook.description}</span>
                </InfoRow>
              )}
              <InfoRow label="HTTP Method">
                <span
                  className={cn(
                    "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.04em]",
                    methodStyle.bg,
                    methodStyle.text,
                  )}
                >
                  {webhook.method}
                </span>
              </InfoRow>
              <InfoRow label="Content Type">
                {webhook.contentType === "json"
                  ? "application/json"
                  : "application/x-www-form-urlencoded"}
              </InfoRow>
              <InfoRow label="Timeout">{webhook.timeout}s</InfoRow>
              <InfoRow label="Retry Attempts">{webhook.retryAttempts}</InfoRow>
            </div>
          </Card>

          {/* Registered Events */}
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-slate-900">Registered Events</h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[12px] font-semibold text-slate-500">
                {webhook.events.length}
              </span>
            </div>
            {webhook.events.length === 0 ? (
              <p className="mt-4 text-[13px] text-slate-400">No events registered.</p>
            ) : (
              <div className="mt-4 flex flex-wrap gap-2">
                {webhook.events.map((eventId) => (
                  <span
                    key={eventId}
                    className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-[12px] font-medium text-brand-600"
                  >
                    {eventMap.get(eventId) ?? eventId}
                  </span>
                ))}
              </div>
            )}
          </Card>

          {/* Security */}
          <Card className="p-6">
            <h2 className="text-[15px] font-semibold text-slate-900">Security</h2>
            <div className="mt-4 divide-y divide-slate-100">
              <InfoRow label="Signature">
                <span className="flex items-center gap-1.5">
                  {webhook.enableSignature ? (
                    <>
                      <ShieldCheck className="h-4 w-4 text-emerald-500" />
                      <span className="text-emerald-700">Enabled</span>
                    </>
                  ) : (
                    <>
                      <ShieldOff className="h-4 w-4 text-slate-400" />
                      <span className="text-slate-500">Disabled</span>
                    </>
                  )}
                </span>
              </InfoRow>
              {webhook.enableSignature && (
                <>
                  <InfoRow label="Secret Key">
                    <span className="flex items-center gap-1 font-mono text-[13px]">
                      {"•".repeat(16)}
                      <CopyButton text={webhook.secretKey} className="ml-2" label="Copy secret" />
                    </span>
                  </InfoRow>
                  <InfoRow label="Header Name">
                    <span className="font-mono text-[13px]">{webhook.headerName}</span>
                  </InfoRow>
                </>
              )}
            </div>
          </Card>
        </div>

        {/* Right sidebar card */}
        <div className="flex flex-col gap-5">
          {/* Status */}
          <Card className="p-6">
            <h2 className="mb-4 text-[15px] font-semibold text-slate-900">Status</h2>
            <StatusBadge status={webhook.status} size="md" />
          </Card>

          {/* Delivery Info */}
          <Card className="p-6">
            <h2 className="text-[15px] font-semibold text-slate-900">Last Delivery</h2>
            <div className="mt-4 flex flex-col gap-3">
              {webhook.lastDelivery ? (
                <>
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400">
                      Delivered At
                    </p>
                    <div className="mt-1">
                      <DateTimeCell date={webhook.lastDelivery} showTime />
                    </div>
                  </div>
                  {webhook.lastResponseCode !== null && (
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400">
                        Response Code
                      </p>
                      <div className="mt-1">
                        <HttpCodeBadge code={webhook.lastResponseCode} />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-[13px] text-slate-400">No deliveries yet.</p>
              )}
            </div>
          </Card>

          {/* Timestamps */}
          <Card className="p-6">
            <h2 className="mb-4 text-[15px] font-semibold text-slate-900">Timestamps</h2>
            <div className="flex flex-col gap-3">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400">
                  Created At
                </p>
                <div className="mt-1">
                  <DateTimeCell date={webhook.createdAt} showTime={false} />
                </div>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400">
                  Updated At
                </p>
                <div className="mt-1">
                  <DateTimeCell date={webhook.updatedAt} showTime={false} />
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Recent Deliveries */}
      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-[15px] font-semibold text-slate-900">Recent Deliveries</h2>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Last {webhook.deliveries.length} delivery attempt
            {webhook.deliveries.length !== 1 ? "s" : ""} for this webhook.
          </p>
        </div>
        <div className="p-1">
          <DataTable<WebhookDelivery>
            columns={deliveryColumns}
            data={webhook.deliveries}
            getRowId={(row) => row.id}
            isLoading={false}
            density="compact"
            emptyState={
              <EmptyState
                title="No Deliveries"
                description="This webhook has not delivered any events yet."
              />
            }
          />
        </div>
      </Card>
    </div>
  );
}
