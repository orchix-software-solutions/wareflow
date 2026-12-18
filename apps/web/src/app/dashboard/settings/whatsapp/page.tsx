"use client";

import { Can } from "@/components/common/can";
import { useState } from "react";
import { RefreshCw, LogOut, MessageCircle } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import {
  useWhatsApp,
  useWhatsAppStatus,
  useWhatsAppQr,
  useConnectWhatsApp,
  useDisconnectWhatsApp,
  useRegenerateWhatsAppQr,
} from "@/hooks/whatsapp";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { toast } from "@/lib/toast";
import type { WhatsAppConnectionStatus } from "@/types/whatsapp";

const QR_STEPS = [
  "Open WhatsApp on your phone.",
  "Tap Menu → Linked Devices.",
  'Tap "Link a Device".',
  "Scan the QR code.",
  "Wait until the connection is established.",
];

const STATUS_BADGE: Record<
  WhatsAppConnectionStatus,
  { label: string; variant: "success" | "warning" | "destructive" | "secondary" }
> = {
  connected: { label: "Connected", variant: "success" },
  connecting: { label: "Connecting", variant: "warning" },
  qr_pending: { label: "Awaiting Scan", variant: "warning" },
  disconnected: { label: "Disconnected", variant: "secondary" },
  session_expired: { label: "Session Expired", variant: "destructive" },
};

function toQrImageSrc(qrCode: string): string {
  return qrCode.startsWith("data:") ? qrCode : `data:image/png;base64,${qrCode}`;
}

export default function WhatsAppSettingsPage() {
  usePageHeader(
    "WhatsApp",
    "Connect WhatsApp to send purchase orders and other business documents.",
  );
  useSeo(
    "WhatsApp",
    "Connect a WhatsApp account to send purchase orders, invoices, and other business documents.",
  );

  const { data: session, isLoading, refetch, isFetching } = useWhatsApp();
  const [confirmDisconnectOpen, setConfirmDisconnectOpen] = useState(false);

  const connect = useConnectWhatsApp();
  const disconnect = useDisconnectWhatsApp();
  const regenerateQr = useRegenerateWhatsAppQr();

  const status = session?.status;
  const showQr = status === "connecting" || status === "qr_pending";

  const { data: qr, isLoading: isQrLoading } = useWhatsAppQr(showQr);
  useWhatsAppStatus(showQr);

  if (isLoading && !session) return <FullPageSpinner />;

  const handleConnect = () => {
    connect.mutate(undefined, {
      onError: (error) => toast.error({ title: "Connect Failed", description: error.message }),
    });
  };

  const handleDisconnect = () => {
    disconnect.mutate(undefined, {
      onSuccess: () => {
        setConfirmDisconnectOpen(false);
        toast.success({
          title: "WhatsApp Disconnected",
          description: "The WhatsApp session has been disconnected.",
        });
      },
      onError: (error) => toast.error({ title: "Disconnect Failed", description: error.message }),
    });
  };

  const handleRegenerateQr = () => {
    regenerateQr.mutate(undefined, {
      onError: (error) =>
        toast.error({ title: "Failed to Refresh QR", description: error.message }),
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      {status === "connected" && session && (
        <Card className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <Avatar
                name={session.connectedName ?? session.sessionName}
                src={session.profilePictureUrl}
                size="lg"
              />
              <div>
                <p className="text-[15px] font-semibold text-slate-900">
                  {session.connectedName ?? session.sessionName}
                </p>
                <p className="text-[13px] text-slate-500">{session.phoneNumber ?? "—"}</p>
              </div>
            </div>
            <Badge variant={STATUS_BADGE[status].variant}>{STATUS_BADGE[status].label}</Badge>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5">
            <div>
              <p className="text-[12px] uppercase tracking-[0.06em] text-slate-400">Session Name</p>
              <p className="mt-1 text-[13px] text-slate-700">{session.sessionName}</p>
            </div>
            <div>
              <p className="text-[12px] uppercase tracking-[0.06em] text-slate-400">
                Last Connected
              </p>
              <div className="mt-1">
                {session.lastConnectedAt ? (
                  <DateTimeCell date={session.lastConnectedAt} />
                ) : (
                  <p className="text-[13px] text-slate-700">Never</p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => refetch()}
              isLoading={isFetching}
            >
              Refresh Status
            </Button>
            <Can permission="settings.edit">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                leftIcon={<LogOut className="h-4 w-4" />}
                onClick={() => setConfirmDisconnectOpen(true)}
              >
                Disconnect
              </Button>
            </Can>
          </div>
        </Card>
      )}

      {(status === "disconnected" || status === "session_expired") && (
        <Card className="p-6">
          <CardHeader className="p-0">
            <CardTitle>Connect WhatsApp</CardTitle>
            <CardDescription>
              {status === "session_expired"
                ? "Your previous WhatsApp session expired. Connect again to keep sending documents."
                : "Link a WhatsApp account to send purchase orders and other business documents directly from WareFlow."}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 pt-5">
            <Can permission="settings.edit">
              <Button type="button" onClick={handleConnect} isLoading={connect.isPending}>
                Connect WhatsApp
              </Button>
            </Can>
          </CardContent>
        </Card>
      )}

      {showQr && (
        <Card className="p-6">
          <CardHeader className="p-0">
            <CardTitle>Scan QR Code</CardTitle>
            <CardDescription>
              Scan this code with WhatsApp on your phone to link your account.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5 p-0 pt-5 sm:flex-row">
            <div className="flex h-48 w-48 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50">
              {isQrLoading ? (
                <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-brand-600" />
              ) : qr?.qrCode ? (
                <img
                  src={toQrImageSrc(qr.qrCode)}
                  alt="WhatsApp pairing QR code"
                  className="h-full w-full object-contain p-2"
                />
              ) : (
                <p className="px-4 text-center text-[13px] text-slate-500">QR code unavailable</p>
              )}
            </div>
            <div className="flex flex-1 flex-col justify-between gap-4">
              <ol className="flex flex-col gap-2">
                {QR_STEPS.map((step, i) => (
                  <li key={step} className="flex gap-2 text-[13px] text-slate-600">
                    <span className="font-semibold text-slate-400">{i + 1}.</span>
                    {step}
                  </li>
                ))}
              </ol>
              <Can permission="settings.edit">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="self-start"
                  leftIcon={<RefreshCw className="h-4 w-4" />}
                  onClick={handleRegenerateQr}
                  isLoading={regenerateQr.isPending}
                >
                  Refresh QR
                </Button>
              </Can>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <MessageCircle className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[14px] font-semibold text-slate-900">How this is used</p>
            <p className="mt-0.5 text-[13px] text-slate-500">
              This WhatsApp account will be used to send Purchase Orders, Sales Orders, Invoices,
              Notifications, and other documents.
            </p>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmDisconnectOpen}
        onOpenChange={setConfirmDisconnectOpen}
        title="Disconnect WhatsApp"
        description="Are you sure you want to disconnect this WhatsApp account?"
        warning="You won't be able to send documents over WhatsApp until you connect again."
        variant="destructive"
        confirmLabel="Disconnect"
        loading={disconnect.isPending}
        onConfirm={handleDisconnect}
      />
    </div>
  );
}
