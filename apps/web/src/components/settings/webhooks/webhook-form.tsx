"use client";

import { useMemo, useState } from "react";
import { Eye, EyeOff, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";
import { OptionToggle } from "@/components/ui/option-toggle";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { useWebhookEvents } from "@/hooks/webhooks";
import type {
  CreateWebhookPayload,
  Webhook,
  WebhookContentType,
  WebhookMethod,
  WebhookStatus,
} from "@/types/webhook";

export interface WebhookFormValues {
  name: string;
  url: string;
  description: string;
  events: string[];
  method: string;
  contentType: string;
  timeout: string;
  retryAttempts: string;
  enableSignature: boolean;
  secretKey: string;
  headerName: string;
  status: string;
}

const DEFAULT_FORM_VALUES: WebhookFormValues = {
  name: "",
  url: "",
  description: "",
  events: [],
  method: "POST",
  contentType: "json",
  timeout: "30",
  retryAttempts: "3",
  enableSignature: false,
  secretKey: "",
  headerName: "X-WareFlow-Signature",
  status: "active",
};

const METHOD_OPTIONS = [
  { label: "POST", value: "POST" },
  { label: "PUT", value: "PUT" },
  { label: "PATCH", value: "PATCH" },
];

const CONTENT_TYPE_OPTIONS = [
  { label: "application/json", value: "json" },
  { label: "application/x-www-form-urlencoded", value: "form" },
];

const TIMEOUT_OPTIONS = [
  { label: "5 seconds", value: "5" },
  { label: "10 seconds", value: "10" },
  { label: "15 seconds", value: "15" },
  { label: "30 seconds", value: "30" },
  { label: "60 seconds", value: "60" },
];

const RETRY_OPTIONS = [
  { label: "No retries", value: "0" },
  { label: "1 retry", value: "1" },
  { label: "2 retries", value: "2" },
  { label: "3 retries", value: "3" },
  { label: "5 retries", value: "5" },
];

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

/** Ensures the currently-selected value is always present as an option (for values created via API/seed). */
function withCurrentValue(
  options: { label: string; value: string }[],
  value: string,
  labelFor: (value: string) => string,
): { label: string; value: string }[] {
  if (!value || options.some((option) => option.value === value)) return options;
  return [...options, { label: labelFor(value), value }];
}

function webhookToFormValues(webhook: Webhook): WebhookFormValues {
  return {
    name: webhook.name,
    url: webhook.url,
    description: webhook.description,
    events: webhook.events,
    method: webhook.method,
    contentType: webhook.contentType,
    timeout: String(webhook.timeout),
    retryAttempts: String(webhook.retryAttempts),
    enableSignature: webhook.enableSignature,
    secretKey: webhook.secretKey,
    headerName: webhook.headerName,
    status: webhook.status,
  };
}

/** Maps the form's string-based values to the API payload. */
export function webhookFormValuesToPayload(values: WebhookFormValues): CreateWebhookPayload {
  return {
    name: values.name.trim(),
    url: values.url.trim(),
    description: values.description.trim() || null,
    events: values.events,
    method: values.method as WebhookMethod,
    contentType: values.contentType as WebhookContentType,
    timeout: Number(values.timeout),
    retryAttempts: Number(values.retryAttempts),
    enableSignature: values.enableSignature,
    secretKey: values.enableSignature ? values.secretKey.trim() : "",
    headerName: values.headerName.trim() || "X-WareFlow-Signature",
    status: values.status as WebhookStatus,
  };
}

function generateSecret(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  return (
    "whsec_" +
    Array.from({ length: 32 }, () => chars[Math.floor(Math.random() * chars.length)]).join("")
  );
}

type FieldErrors = Partial<Record<"name" | "url" | "events" | "secretKey", string>>;

interface WebhookFormProps {
  defaultValues?: Webhook;
  onCancel: () => void;
  onSubmit: (values: WebhookFormValues) => void;
  submitLabel?: string;
  isSubmitting?: boolean;
}

export function WebhookForm({
  defaultValues,
  onCancel,
  onSubmit,
  submitLabel = "Save Webhook",
  isSubmitting = false,
}: WebhookFormProps) {
  const [values, setValues] = useState<WebhookFormValues>(
    defaultValues ? webhookToFormValues(defaultValues) : DEFAULT_FORM_VALUES,
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [showSecret, setShowSecret] = useState(false);

  const { data: events = [] } = useWebhookEvents();
  const eventOptions = useMemo(
    () => events.map((event) => ({ label: event.label, value: event.id })),
    [events],
  );
  const timeoutOptions = useMemo(
    () => withCurrentValue(TIMEOUT_OPTIONS, values.timeout, (v) => `${v} seconds`),
    [values.timeout],
  );
  const retryOptions = useMemo(
    () => withCurrentValue(RETRY_OPTIONS, values.retryAttempts, (v) => `${v} retries`),
    [values.retryAttempts],
  );

  function set<K extends keyof WebhookFormValues>(key: K, value: WebhookFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function validate(): boolean {
    const next: FieldErrors = {};
    if (!values.name.trim()) next.name = "Name is required";
    if (!values.url.trim()) next.url = "Endpoint URL is required";
    else if (!/^https?:\/\//i.test(values.url.trim())) next.url = "Enter a valid URL (http/https)";
    if (values.events.length === 0) next.events = "Select at least one event";
    if (values.enableSignature && !values.secretKey.trim())
      next.secretKey = "Secret key is required when signature is enabled";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;
    onSubmit(values);
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      {/* Basic Information */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Basic Information</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Name and endpoint details for this webhook.
        </p>
        <div className="mt-5 flex flex-col gap-4">
          <Input
            label="Webhook Name"
            required
            value={values.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="e.g. Inventory Sync"
            maxLength={60}
            hint={`${values.name.length}/60 characters`}
            error={errors.name}
          />
          <Input
            label="Endpoint URL"
            required
            value={values.url}
            onChange={(e) => set("url", e.target.value)}
            placeholder="https://api.example.com/webhooks/wareflow"
            error={errors.url}
          />
          <Textarea
            label="Description"
            value={values.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="What does this webhook do?"
            rows={3}
          />
        </div>
      </Card>

      {/* Events */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Events</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Select the events that will trigger this webhook.
        </p>
        <div className="mt-5">
          <MultiSelect
            label="Subscribed Events"
            required
            options={eventOptions}
            value={values.events}
            onChange={(v) => set("events", v)}
            placeholder="Select events..."
            error={errors.events}
          />
        </div>
      </Card>

      {/* Request Settings */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Request Settings</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Configure how the HTTP request is sent to your endpoint.
        </p>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="HTTP Method"
            options={METHOD_OPTIONS}
            value={values.method}
            onValueChange={(v) => set("method", v)}
          />
          <Select
            label="Content Type"
            options={CONTENT_TYPE_OPTIONS}
            value={values.contentType}
            onValueChange={(v) => set("contentType", v)}
          />
          <Select
            label="Timeout"
            options={timeoutOptions}
            value={values.timeout}
            onValueChange={(v) => set("timeout", v)}
          />
          <Select
            label="Retry Attempts"
            options={retryOptions}
            value={values.retryAttempts}
            onValueChange={(v) => set("retryAttempts", v)}
          />
        </div>
      </Card>

      {/* Security */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Security</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Optionally sign payloads with an HMAC secret so your endpoint can verify authenticity.
        </p>
        <div className="mt-5 flex flex-col gap-4">
          <Checkbox
            checked={values.enableSignature}
            onChange={(v) => set("enableSignature", v)}
            label="Enable Signature Verification"
            hint="WareFlow will include an HMAC-SHA256 signature with each request."
          />

          {values.enableSignature && (
            <div className="flex flex-col gap-4 rounded-[10px] border border-slate-100 bg-slate-50 p-4">
              <div className="relative">
                <Input
                  label="Secret Key"
                  required
                  value={values.secretKey}
                  onChange={(e) => set("secretKey", e.target.value)}
                  type={showSecret ? "text" : "password"}
                  placeholder="whsec_..."
                  error={errors.secretKey}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowSecret((s) => !s)}
                      className="text-slate-400 hover:text-slate-600"
                      aria-label={showSecret ? "Hide secret" : "Show secret"}
                    >
                      {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  }
                />
                <button
                  type="button"
                  onClick={() => set("secretKey", generateSecret())}
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-brand-600 hover:text-brand-500"
                >
                  <RefreshCw className="h-3 w-3" />
                  Generate secret
                </button>
              </div>
              <Input
                label="Signature Header Name"
                value={values.headerName}
                onChange={(e) => set("headerName", e.target.value)}
                placeholder="X-WareFlow-Signature"
                hint="The HTTP header that will carry the signature."
              />
            </div>
          )}
        </div>
      </Card>

      {/* Status */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Status</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Inactive webhooks will not receive events until re-activated.
        </p>
        <div className="mt-5">
          <OptionToggle
            label="Webhook Status"
            options={STATUS_OPTIONS}
            value={values.status}
            onChange={(v) => set("status", v)}
            fullWidth
          />
        </div>
      </Card>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3">
        <Button variant="outline" type="button" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="button" onClick={handleSubmit} isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
