"use client";

import { Can } from "@/components/common/can";
import { useCan } from "@/hooks/use-can";
import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Info, Send } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useEmailSettings, useUpdateEmailSettings, useSendTestEmail } from "@/hooks/email";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import type { EmailProvider, EmailSettings } from "@/types/email";

const isBlank = (v: string) => v.trim() === "";

const emailField = z
  .string()
  .trim()
  .refine((v) => isBlank(v) || z.string().email().safeParse(v).success, "Invalid email address");

const baseFieldsSchema = {
  fromName: z.string().trim(),
  fromEmail: emailField,
};

const smtpFormSchema = z.object({
  provider: z.literal("smtp"),
  ...baseFieldsSchema,
  smtpHost: z.string().trim().min(1, "SMTP host is required"),
  smtpPort: z
    .string()
    .trim()
    .refine((v) => {
      if (isBlank(v)) return false;
      const n = Number(v);
      return Number.isInteger(n) && n >= 1 && n <= 65535;
    }, "SMTP port must be between 1 and 65535"),
  smtpSecure: z.boolean(),
  smtpUsername: z.string().trim().min(1, "SMTP username is required"),
  smtpPassword: z.string().trim(),
  smtpIgnoreTls: z.boolean(),
  smtpRequireTls: z.boolean(),
});

const gmailFormSchema = z.object({
  provider: z.literal("gmail"),
  ...baseFieldsSchema,
  gmailEmail: z.string().trim().email("Invalid Gmail address"),
  gmailAppPassword: z.string().trim(),
});

const emailSettingsFormSchema = z.discriminatedUnion("provider", [smtpFormSchema, gmailFormSchema]);

type EmailSettingsFormValues = z.infer<typeof emailSettingsFormSchema>;
type SmtpFormValues = Extract<EmailSettingsFormValues, { provider: "smtp" }>;
type GmailFormValues = Extract<EmailSettingsFormValues, { provider: "gmail" }>;

const EMPTY_SMTP: SmtpFormValues = {
  provider: "smtp",
  fromName: "",
  fromEmail: "",
  smtpHost: "",
  smtpPort: "",
  smtpSecure: false,
  smtpUsername: "",
  smtpPassword: "",
  smtpIgnoreTls: false,
  smtpRequireTls: false,
};

const EMPTY_GMAIL: GmailFormValues = {
  provider: "gmail",
  fromName: "",
  fromEmail: "",
  gmailEmail: "",
  gmailAppPassword: "",
};

function toDefaultValues(data: EmailSettings | undefined): EmailSettingsFormValues {
  if (!data) return EMPTY_SMTP;

  const base = {
    fromName: data.fromName ?? "",
    fromEmail: data.fromEmail ?? "",
  };

  if (data.provider === "gmail") {
    return { provider: "gmail", ...base, gmailEmail: data.gmailEmail ?? "", gmailAppPassword: "" };
  }

  return {
    provider: "smtp",
    ...base,
    smtpHost: data.smtpHost ?? "",
    smtpPort: data.smtpPort != null ? String(data.smtpPort) : "",
    smtpSecure: data.smtpSecure,
    smtpUsername: data.smtpUsername ?? "",
    smtpPassword: "",
    smtpIgnoreTls: data.smtpIgnoreTls,
    smtpRequireTls: data.smtpRequireTls,
  };
}

function toNullable(v: string): string | null {
  return isBlank(v) ? null : v.trim();
}

function buildPayload(values: EmailSettingsFormValues) {
  const base = {
    fromName: toNullable(values.fromName),
    fromEmail: toNullable(values.fromEmail),
  };

  if (values.provider === "gmail") {
    return {
      provider: "gmail" as const,
      ...base,
      gmailEmail: values.gmailEmail.trim(),
      ...(values.gmailAppPassword.trim()
        ? { gmailAppPassword: values.gmailAppPassword.trim() }
        : {}),
    };
  }

  return {
    provider: "smtp" as const,
    ...base,
    smtpHost: values.smtpHost.trim(),
    smtpPort: Number(values.smtpPort),
    smtpSecure: values.smtpSecure,
    smtpUsername: values.smtpUsername.trim(),
    ...(values.smtpPassword.trim() ? { smtpPassword: values.smtpPassword.trim() } : {}),
    smtpIgnoreTls: values.smtpIgnoreTls,
    smtpRequireTls: values.smtpRequireTls,
  };
}

const PROVIDER_OPTIONS: { value: EmailProvider; title: string; description: string }[] = [
  {
    value: "smtp",
    title: "SMTP Server",
    description: "Connect any SMTP mail server with host and credentials.",
  },
  {
    value: "gmail",
    title: "Gmail App Password",
    description: "Send through a Gmail account using an app password.",
  },
];

function passwordPlaceholder(hasExisting: boolean | undefined) {
  return hasExisting ? "•••••••• (leave blank to keep current password)" : "Enter password";
}

export default function EmailSettingsPage() {
  const { can } = useCan();
  usePageHeader(
    "Email",
    "Configure the outgoing email provider used to send documents and notifications.",
  );
  useSeo(
    "Email",
    "Configure the outgoing email provider used to send documents and notifications.",
  );

  const { data: settings, isLoading } = useEmailSettings();
  const updateEmailSettings = useUpdateEmailSettings();
  const sendTestEmail = useSendTestEmail();

  const form = useForm<EmailSettingsFormValues>({
    resolver: zodResolver(emailSettingsFormSchema),
    defaultValues: EMPTY_SMTP,
  });

  useEffect(() => {
    if (settings) form.reset(toDefaultValues(settings));
  }, [settings, form]);

  const provider = form.watch("provider");
  const errors = form.formState.errors as Record<string, { message?: string } | undefined>;

  const [testEmail, setTestEmail] = useState("");
  const [testEmailError, setTestEmailError] = useState("");

  function handleProviderChange(next: EmailProvider) {
    if (next === provider) return;
    const current = form.getValues();
    const base = {
      fromName: current.fromName,
      fromEmail: current.fromEmail,
    };
    form.reset(next === "gmail" ? { ...EMPTY_GMAIL, ...base } : { ...EMPTY_SMTP, ...base });
  }

  const onSubmit = form.handleSubmit((values) => {
    const payload = buildPayload(values);
    updateEmailSettings.mutate(payload, {
      onSuccess: (data) => {
        toast.success({
          title: "Email Settings Saved",
          description: "Your changes have been saved.",
        });
        form.reset(toDefaultValues(data));
      },
      onError: (error) => {
        toast.error({ title: "Save Failed", description: error.message });
      },
    });
  });

  function handleCancel() {
    form.reset(toDefaultValues(settings));
  }

  function handleSendTest() {
    const trimmed = testEmail.trim();
    if (!trimmed || !z.string().email().safeParse(trimmed).success) {
      setTestEmailError("Enter a valid email address");
      return;
    }
    setTestEmailError("");
    sendTestEmail.mutate(trimmed, {
      onSuccess: (res) => {
        if (res.success) {
          toast.success({ title: "Test Email Sent", description: res.message });
        } else {
          toast.error({ title: "Test Email Failed", description: res.error ?? res.message });
        }
      },
      onError: (error) => {
        toast.error({ title: "Test Email Failed", description: error.message });
      },
    });
  }

  if (isLoading && !settings) return <FullPageSpinner />;

  return (
    <fieldset
      disabled={!can("settings.edit")}
      className="min-w-0 border-0 p-0 mx-auto flex w-full max-w-2xl flex-col gap-5"
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        {/* Email Provider */}
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-slate-900">Email Provider</h2>
          <p className="mt-0.5 text-[13px] text-slate-500">Choose how outgoing email is sent.</p>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {PROVIDER_OPTIONS.map((option) => {
              const selected = provider === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleProviderChange(option.value)}
                  className={cn(
                    "rounded-lg border bg-white p-4 text-left transition-colors duration-150",
                    selected
                      ? "border-brand-600 ring-2 ring-brand-600/20"
                      : "border-slate-200 hover:border-slate-300",
                  )}
                >
                  <p className="text-[13px] font-semibold text-slate-900">{option.title}</p>
                  <p className="mt-0.5 text-[12px] text-slate-500">{option.description}</p>
                </button>
              );
            })}
          </div>
        </Card>

        {/* General */}
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-slate-900">General</h2>
          <p className="mt-0.5 text-[13px] text-slate-500">
            The sender identity used on outgoing email.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="From Name"
              placeholder="WareFlow"
              {...form.register("fromName")}
              error={errors.fromName?.message}
            />
            <Input
              label="From Email"
              type="email"
              placeholder="noreply@company.com"
              {...form.register("fromEmail")}
              error={errors.fromEmail?.message}
            />
          </div>
        </Card>

        {/* SMTP Settings */}
        {provider === "smtp" && (
          <Card className="p-6">
            <h2 className="text-[15px] font-semibold text-slate-900">SMTP Settings</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Credentials for your SMTP mail server.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="SMTP Host"
                required
                placeholder="smtp.example.com"
                {...form.register("smtpHost")}
                error={errors.smtpHost?.message}
              />
              <Input
                label="SMTP Port"
                required
                type="number"
                placeholder="587"
                {...form.register("smtpPort")}
                error={errors.smtpPort?.message}
              />
              <Input
                label="SMTP Username"
                required
                {...form.register("smtpUsername")}
                error={errors.smtpUsername?.message}
              />
              <Input
                label="SMTP Password"
                type="password"
                placeholder={passwordPlaceholder(settings?.hasSmtpPassword)}
                {...form.register("smtpPassword")}
                error={errors.smtpPassword?.message}
              />
            </div>

            <div className="mt-5 flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:flex-wrap sm:gap-6">
              <Controller
                control={form.control}
                name="smtpSecure"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onChange={field.onChange}
                    label="Use SSL/TLS"
                    hint="Typically for port 465"
                  />
                )}
              />
              <Controller
                control={form.control}
                name="smtpIgnoreTls"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onChange={field.onChange}
                    label="Ignore TLS"
                    hint="Skip STARTTLS negotiation"
                  />
                )}
              />
              <Controller
                control={form.control}
                name="smtpRequireTls"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onChange={field.onChange}
                    label="Require TLS"
                    hint="Reject non-TLS connections"
                  />
                )}
              />
            </div>
          </Card>
        )}

        {/* Gmail Settings */}
        {provider === "gmail" && (
          <Card className="p-6">
            <h2 className="text-[15px] font-semibold text-slate-900">Gmail Settings</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Send using a Gmail account and app password.
            </p>

            <div className="mt-5 flex items-start gap-2.5 rounded-[10px] border border-brand-100 bg-brand-50 px-4 py-3">
              <Info className="mt-px h-4 w-4 shrink-0 text-brand-600" />
              <p className="text-[13px] leading-relaxed text-brand-700">
                Gmail requires an App Password instead of your regular account password. Generate
                one from your Google Account&apos;s security settings.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Gmail Address"
                required
                type="email"
                placeholder="you@gmail.com"
                {...form.register("gmailEmail")}
                error={errors.gmailEmail?.message}
              />
              <Input
                label="App Password"
                type="password"
                placeholder={passwordPlaceholder(settings?.hasGmailAppPassword)}
                {...form.register("gmailAppPassword")}
                error={errors.gmailAppPassword?.message}
              />
            </div>
          </Card>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-3">
          <Can permission="settings.edit">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={updateEmailSettings.isPending}
            >
              Cancel
            </Button>
          </Can>
          <Can permission="settings.edit">
            <Button
              type="submit"
              isLoading={updateEmailSettings.isPending}
              disabled={updateEmailSettings.isPending}
            >
              Save Changes
            </Button>
          </Can>
        </div>
      </form>

      {/* Test Email */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Test Email</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Send a test email using the currently saved provider settings.
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex-1">
            <Input
              label="Recipient Email"
              type="email"
              placeholder="you@company.com"
              value={testEmail}
              onChange={(e) => {
                setTestEmail(e.target.value);
                setTestEmailError("");
              }}
              error={testEmailError}
            />
          </div>
          <Button
            type="button"
            className="sm:mt-6"
            leftIcon={<Send className="h-4 w-4" />}
            isLoading={sendTestEmail.isPending}
            disabled={sendTestEmail.isPending}
            onClick={handleSendTest}
          >
            Send Test Email
          </Button>
        </div>
      </Card>
    </fieldset>
  );
}
