import nodemailer from "nodemailer";
import { ServiceUnavailableError } from "@/core";
import { findEmailSettings } from "@/modules/email/email.repository";
import { decrypt } from "@/infra/crypto";

export interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType?: string;
}

export interface EmailService {
  sendMail(params: {
    to: string;
    subject: string;
    body: string;
    attachments?: EmailAttachment[];
  }): Promise<void>;
}

/**
 * Builds a nodemailer-backed EmailService from the DB-stored `email_settings` row.
 * The stored password is decrypted here, right before the transporter is built, and
 * held only for the lifetime of this function call — it is never cached or logged.
 */
function buildEmailServiceFromRow(
  row: NonNullable<Awaited<ReturnType<typeof findEmailSettings>>>,
): EmailService {
  const from = row.fromEmail ? `"${row.fromName ?? ""}" <${row.fromEmail}>` : undefined;

  const timeouts = {
    ...(row.connectionTimeout ? { connectionTimeout: row.connectionTimeout } : {}),
    ...(row.socketTimeout ? { socketTimeout: row.socketTimeout } : {}),
  };

  const transporter =
    row.provider === "gmail"
      ? nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: row.gmailEmail ?? undefined,
            pass: row.gmailAppPasswordEncrypted
              ? decrypt(row.gmailAppPasswordEncrypted)
              : undefined,
          },
          ...timeouts,
        })
      : nodemailer.createTransport({
          host: row.smtpHost ?? undefined,
          port: row.smtpPort ?? undefined,
          secure: row.smtpSecure,
          ignoreTLS: row.smtpIgnoreTls,
          requireTLS: row.smtpRequireTls,
          auth: row.smtpUsername
            ? {
                user: row.smtpUsername,
                pass: row.smtpPasswordEncrypted ? decrypt(row.smtpPasswordEncrypted) : undefined,
              }
            : undefined,
          ...timeouts,
        });

  return {
    async sendMail(params) {
      await transporter.sendMail({
        from: from ?? row.smtpUsername ?? row.gmailEmail ?? undefined,
        to: params.to,
        subject: params.subject,
        text: params.body,
        attachments: params.attachments,
        replyTo: row.replyTo ?? undefined,
      });
    },
  };
}

/**
 * Reads email settings from the DB on every call rather than caching a transporter,
 * since settings can change at runtime via `PUT /api/settings/email` and callers
 * (e.g. purchase-orders) send at most a few emails per request — the extra query is
 * cheap next to actually delivering mail. Now async because it needs a DB round trip;
 * the one existing caller (purchase-orders.service.ts) was updated to
 * `await (await getEmailService()).sendMail(...)`.
 *
 * Throws rather than falling back to a silent no-op: callers use this to send
 * user-triggered mail (e.g. "send PO by email"), so an unconfigured provider must
 * surface as an error the caller can show, not a swallowed success.
 */
export async function getEmailService(): Promise<EmailService> {
  const row = await findEmailSettings();
  if (!row) {
    throw new ServiceUnavailableError(
      "Email provider is not configured. Configure it in Settings → Email.",
    );
  }
  return buildEmailServiceFromRow(row);
}
