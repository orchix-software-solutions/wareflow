export type EmailProvider = "smtp" | "gmail";

export interface EmailSettings {
  provider: EmailProvider;
  fromName: string | null;
  fromEmail: string | null;
  smtpHost: string | null;
  smtpPort: number | null;
  smtpSecure: boolean;
  smtpUsername: string | null;
  smtpIgnoreTls: boolean;
  smtpRequireTls: boolean;
  gmailEmail: string | null;
  replyTo: string | null;
  connectionTimeout: number | null;
  socketTimeout: number | null;
  hasSmtpPassword: boolean;
  hasGmailAppPassword: boolean;
}

export interface SendTestEmailResponse {
  success: boolean;
  message: string;
  error?: string;
}

interface UpdateEmailSettingsBase {
  fromName: string | null;
  fromEmail: string | null;
}

export type UpdateEmailSettingsPayload =
  | (UpdateEmailSettingsBase & {
      provider: "smtp";
      smtpHost: string;
      smtpPort: number;
      smtpSecure: boolean;
      smtpUsername: string;
      smtpPassword?: string;
      smtpIgnoreTls: boolean;
      smtpRequireTls: boolean;
    })
  | (UpdateEmailSettingsBase & {
      provider: "gmail";
      gmailEmail: string;
      gmailAppPassword?: string;
    });
