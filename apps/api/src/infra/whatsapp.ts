import { logger, ServiceUnavailableError } from "@/core";
import { env } from "@/config/env";

export interface WhatsAppService {
  sendMessage(params: { to: string; message: string }): Promise<void>;
}

/**
 * No-op WhatsApp provider — logs what would have been sent instead of calling a real
 * WhatsApp Business API. `purchase-orders.service.ts` now sends through `evolutionApiService`
 * directly, so this is currently unused; kept exported as the fallback interface for any
 * future caller that wants best-effort/optional WhatsApp sending without an Evolution instance.
 */
export const noopWhatsAppService: WhatsAppService = {
  async sendMessage(params) {
    logger.info(
      { to: params.to, message: params.message },
      "WhatsApp send skipped — no WhatsApp provider configured (noop)",
    );
  },
};

/** Domain-level connection status for an Evolution API instance. */
export type WhatsAppConnectionStatus =
  "disconnected" | "connecting" | "qr_pending" | "connected" | "session_expired";

export interface WhatsAppQrCode {
  qrCode: string | null;
  pairingCode: string | null;
}

export interface WhatsAppProfile {
  phoneNumber: string | null;
  profileName: string | null;
  profilePictureUrl: string | null;
}

/** Shape of Evolution's `/instance/connectionState/{instanceName}` response. */
type ConnectionStateResponse = {
  instance?: { instanceName?: string; state?: string };
};

/**
 * Thin, defensive fetch wrapper for the Evolution API. Never throws on a 404 (the instance
 * simply doesn't exist yet) — callers that pass `treatNotFoundAsNull` get `null` back instead.
 */
async function evolutionFetch(
  path: string,
  options: { method?: string; body?: unknown; treatNotFoundAsNull?: boolean } = {},
): Promise<unknown> {
  const url = `${env.EVOLUTION_API_URL}${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers: {
        apikey: env.EVOLUTION_API_KEY,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new ServiceUnavailableError(`Could not reach Evolution API: ${detail}`);
  }

  if (response.status === 404 && options.treatNotFoundAsNull) {
    return null;
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => response.statusText);
    throw new ServiceUnavailableError(`Could not reach Evolution API: ${detail}`);
  }

  return response.json().catch(() => null);
}

function readString(source: Record<string, unknown>, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.length > 0) return value;
  }
  return null;
}

/** Evolution API v2 client — see apps/api/src/config/env.ts for base URL / API key config. */
export const evolutionApiService = {
  async createInstance(instanceName: string): Promise<void> {
    await evolutionFetch("/instance/create", {
      method: "POST",
      body: { instanceName, qrcode: true, integration: "WHATSAPP-BAILEYS" },
    });
  },

  async getQrCode(instanceName: string): Promise<WhatsAppQrCode> {
    const data = await evolutionFetch(`/instance/connect/${instanceName}`, {
      treatNotFoundAsNull: true,
    });

    if (!data || typeof data !== "object") return { qrCode: null, pairingCode: null };

    const record = data as Record<string, unknown>;
    return {
      qrCode: readString(record, "base64", "qrcode"),
      pairingCode: readString(record, "pairingCode", "code"),
    };
  },

  async getConnectionState(instanceName: string): Promise<WhatsAppConnectionStatus> {
    const data = (await evolutionFetch(`/instance/connectionState/${instanceName}`, {
      treatNotFoundAsNull: true,
    })) as ConnectionStateResponse | null;

    const state = data?.instance?.state;
    if (state === "open") return "connected";
    if (state === "connecting") return "connecting";
    if (state === "close") return "disconnected";
    return "disconnected";
  },

  async getInstanceProfile(instanceName: string): Promise<WhatsAppProfile | null> {
    const data = await evolutionFetch(`/instance/fetchInstances?instanceName=${instanceName}`, {
      treatNotFoundAsNull: true,
    });

    if (!data) return null;

    // Evolution returns either a single object or an array of matching instances.
    const entry = Array.isArray(data) ? data[0] : data;
    if (!entry || typeof entry !== "object") return null;

    const record = entry as Record<string, unknown>;
    return {
      phoneNumber: readString(record, "ownerJid", "number"),
      profileName: readString(record, "profileName"),
      profilePictureUrl: readString(record, "profilePicUrl", "profilePictureUrl"),
    };
  },

  async logout(instanceName: string): Promise<void> {
    await evolutionFetch(`/instance/logout/${instanceName}`, { method: "DELETE" });
  },

  async deleteInstance(instanceName: string): Promise<void> {
    await evolutionFetch(`/instance/delete/${instanceName}`, { method: "DELETE" });
  },

  async sendTextMessage(params: {
    instanceName: string;
    to: string;
    message: string;
  }): Promise<void> {
    await evolutionFetch(`/message/sendText/${params.instanceName}`, {
      method: "POST",
      body: { number: params.to, text: params.message },
    });
  },

  async sendDocumentMessage(params: {
    instanceName: string;
    to: string;
    base64: string;
    fileName: string;
    caption?: string;
  }): Promise<void> {
    await evolutionFetch(`/message/sendMedia/${params.instanceName}`, {
      method: "POST",
      body: {
        number: params.to,
        mediatype: "document",
        media: params.base64,
        fileName: params.fileName,
        caption: params.caption,
      },
    });
  },
};
