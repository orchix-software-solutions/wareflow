import type { EmailSettings, NewEmailSettings } from "@wareflow/db";
import { BadRequestError } from "@/core";
import { encrypt } from "@/infra/crypto";
import { getEmailService } from "@/infra/email";
import { findEmailSettings, upsertEmailSettings } from "./email.repository";
import type { EmailSettingsResponse, SendTestEmailResponse } from "./email.types";
import type { SendTestEmailInput, UpdateEmailSettingsInput } from "./email.validator";

function toResponse(row: EmailSettings | undefined): EmailSettingsResponse {
  return {
    provider: (row?.provider as EmailSettingsResponse["provider"]) ?? "smtp",
    fromName: row?.fromName ?? null,
    fromEmail: row?.fromEmail ?? null,
    smtpHost: row?.smtpHost ?? null,
    smtpPort: row?.smtpPort ?? null,
    smtpSecure: row?.smtpSecure ?? false,
    smtpUsername: row?.smtpUsername ?? null,
    smtpIgnoreTls: row?.smtpIgnoreTls ?? false,
    smtpRequireTls: row?.smtpRequireTls ?? false,
    gmailEmail: row?.gmailEmail ?? null,
    replyTo: row?.replyTo ?? null,
    connectionTimeout: row?.connectionTimeout ?? null,
    socketTimeout: row?.socketTimeout ?? null,
    hasSmtpPassword: Boolean(row?.smtpPasswordEncrypted),
    hasGmailAppPassword: Boolean(row?.gmailAppPasswordEncrypted),
  };
}

export async function getEmailSettings(): Promise<EmailSettingsResponse> {
  const row = await findEmailSettings();
  return toResponse(row);
}

export async function updateEmailSettings(
  input: UpdateEmailSettingsInput,
): Promise<EmailSettingsResponse> {
  // Discriminated union: only the fields for the selected provider are present on
  // `input`, so the other provider's columns are cleared to null on switch.
  const data: Partial<NewEmailSettings> = {
    provider: input.provider,
    fromName: input.fromName ?? null,
    fromEmail: input.fromEmail ?? null,
    replyTo: input.replyTo ?? null,
    connectionTimeout: input.connectionTimeout ?? null,
    socketTimeout: input.socketTimeout ?? null,
    smtpHost: input.provider === "smtp" ? input.smtpHost : null,
    smtpPort: input.provider === "smtp" ? input.smtpPort : null,
    smtpSecure: input.provider === "smtp" ? (input.smtpSecure ?? false) : false,
    smtpUsername: input.provider === "smtp" ? input.smtpUsername : null,
    smtpIgnoreTls: input.provider === "smtp" ? (input.smtpIgnoreTls ?? false) : false,
    smtpRequireTls: input.provider === "smtp" ? (input.smtpRequireTls ?? false) : false,
    gmailEmail: input.provider === "gmail" ? input.gmailEmail : null,
  };

  // Omitted/blank password fields mean "keep the existing stored secret" — only
  // touch the encrypted columns when a real replacement value was provided.
  if (input.provider === "smtp" && input.smtpPassword) {
    data.smtpPasswordEncrypted = encrypt(input.smtpPassword);
  }
  if (input.provider === "gmail" && input.gmailAppPassword) {
    data.gmailAppPasswordEncrypted = encrypt(input.gmailAppPassword);
  }

  const row = await upsertEmailSettings(data);
  return toResponse(row);
}

/**
 * Tests the currently SAVED settings, not unsaved form state — the frontend saves
 * before testing. Send failures (bad SMTP config) are an expected outcome the
 * frontend shows inline, so they're returned in the payload rather than thrown.
 */
export async function sendTestEmail(input: SendTestEmailInput): Promise<SendTestEmailResponse> {
  const row = await findEmailSettings();
  if (!row) {
    throw new BadRequestError("Configure and save email settings before sending a test email.");
  }

  try {
    const service = await getEmailService();
    await service.sendMail({
      to: input.recipientEmail,
      subject: "WareFlow Test Email",
      body: "This is a test email from WareFlow to confirm your email settings are working correctly.",
    });
    return { success: true, message: "Test email sent successfully." };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return { success: false, message: "Failed to send test email.", error: detail };
  }
}
