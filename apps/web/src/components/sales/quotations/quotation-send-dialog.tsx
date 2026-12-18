"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Send, Loader2 } from "lucide-react";
import { ResponsiveDialog } from "@/components/common/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { OptionToggle } from "@/components/ui/option-toggle";
import { toast } from "@/lib/toast";
import {
  useSendQuotationEmail,
  useSendQuotationWhatsApp,
  fetchQuotationPrintHtml,
} from "@/hooks/quotations";
import { useWhatsApp } from "@/hooks/whatsapp";
import type { Quotation } from "@/types/quotation";

const WHATSAPP_NOT_CONNECTED_MESSAGE =
  "WhatsApp isn't connected. Connect it from Settings to send this way.";

type SendChannel = "email" | "whatsapp";

interface QuotationSendDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotation: Quotation | null;
  onSent?: (quotation: Quotation) => void;
}

/** Email vs WhatsApp send dialog for a quotation, with an inline HTML preview. */
export function QuotationSendDialog({
  open,
  onOpenChange,
  quotation,
  onSent,
}: QuotationSendDialogProps) {
  const router = useRouter();
  const sendEmail = useSendQuotationEmail(quotation?.id ?? "");
  const sendWhatsApp = useSendQuotationWhatsApp(quotation?.id ?? "");
  const { data: whatsapp } = useWhatsApp({ enabled: open });

  const [channel, setChannel] = useState<SendChannel>("email");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [isFetchingPreview, setIsFetchingPreview] = useState(false);

  useEffect(() => {
    if (!open || !quotation) return;
    setChannel("email");
    setTo(quotation.customerEmail ?? "");
    setSubject(`Quotation ${quotation.quotationNumber}`);
    setMessage("");
    setError("");
    setPreviewHtml(null);

    setIsFetchingPreview(true);
    fetchQuotationPrintHtml(quotation.id)
      .then(setPreviewHtml)
      .catch(() => setPreviewHtml(null))
      .finally(() => setIsFetchingPreview(false));
  }, [open, quotation]);

  function onChannelChange(value: string) {
    const next = value as SendChannel;
    setChannel(next);
    setTo(next === "email" ? (quotation?.customerEmail ?? "") : (quotation?.customerPhone ?? ""));
    setError("");
  }

  const whatsappNotConnected = channel === "whatsapp" && whatsapp?.status !== "connected";

  function goToWhatsAppSettings() {
    onOpenChange(false);
    router.push("/dashboard/settings/whatsapp");
  }

  async function handleSubmit() {
    if (!quotation) return;
    if (!to.trim()) {
      setError(
        channel === "email" ? "Recipient email is required." : "Recipient phone is required.",
      );
      return;
    }
    if (whatsappNotConnected) {
      toast.error({ title: "WhatsApp Not Connected", description: WHATSAPP_NOT_CONNECTED_MESSAGE });
      return;
    }
    try {
      const sent =
        channel === "email"
          ? await sendEmail.mutateAsync({
              to: to.trim(),
              subject: subject.trim() || undefined,
              message: message.trim() || undefined,
            })
          : await sendWhatsApp.mutateAsync({
              to: to.trim(),
              message: message.trim() || undefined,
            });
      toast.success({
        title: "Quotation Sent",
        description: `"${quotation.quotationNumber}" was sent via ${channel === "email" ? "email" : "WhatsApp"}.`,
      });
      onSent?.(sent);
      onOpenChange(false);
    } catch (err) {
      toast.error({
        title: "Could Not Send Quotation",
        description: err instanceof Error ? err.message : "Something went wrong.",
      });
    }
  }

  const isSending = sendEmail.isPending || sendWhatsApp.isPending;

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Send Quotation"
      description={
        quotation
          ? `Send "${quotation.quotationNumber}" to ${quotation.customerName}.`
          : "Send this quotation to the customer."
      }
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            leftIcon={<Send className="h-4 w-4" />}
            isLoading={isSending}
            disabled={whatsappNotConnected}
            onClick={handleSubmit}
          >
            Send
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {/* A4 thumbnail preview */}
        <div className="flex items-center justify-center py-2">
          <div
            className="relative overflow-hidden bg-white"
            style={{
              width: 200,
              height: 283,
              border: "1px solid #CBD5E1",
              boxShadow: "0 4px 16px 0 rgba(0,0,0,0.12), 0 1px 4px 0 rgba(0,0,0,0.06)",
              borderRadius: 2,
            }}
          >
            {isFetchingPreview ? (
              <div className="flex h-full items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
              </div>
            ) : previewHtml ? (
              <iframe
                srcDoc={previewHtml}
                title="Quotation Preview"
                style={{
                  width: 794,
                  height: 1123,
                  border: "none",
                  pointerEvents: "none",
                  transform: `scale(${200 / 794})`,
                  transformOrigin: "top left",
                  display: "block",
                }}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-[11px] text-slate-400">
                Preview unavailable
              </div>
            )}
          </div>
        </div>

        <OptionToggle
          label="Share Via"
          fullWidth
          options={[
            { label: "Email", value: "email" },
            { label: "WhatsApp", value: "whatsapp" },
          ]}
          value={channel}
          onChange={onChannelChange}
        />

        {whatsappNotConnected && (
          <div className="flex items-center justify-between gap-3 rounded-[10px] border border-amber-200 bg-amber-50 px-4 py-3">
            <p className="text-[13px] text-amber-800">{WHATSAPP_NOT_CONNECTED_MESSAGE}</p>
            <Button variant="ghost" size="sm" onClick={goToWhatsAppSettings}>
              Connect
            </Button>
          </div>
        )}
        <Input
          label={channel === "email" ? "Recipient Email" : "Recipient Phone"}
          required
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            setError("");
          }}
          error={error}
        />
        {channel === "email" && (
          <Input label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
        )}
        <Textarea
          label="Message"
          placeholder="Optional message to include"
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>
    </ResponsiveDialog>
  );
}
