import { evolutionApiService, type WhatsAppConnectionStatus } from "@/infra";
import { BadRequestError, ConflictError, NotFoundError } from "@/core";
import {
  whatsappInstanceName,
  findWhatsAppSession,
  createWhatsAppSession,
  updateWhatsAppSession,
} from "./whatsapp.repository";
import type { WhatsAppQrResponse, WhatsAppSessionResponse } from "./whatsapp.types";
import type { WhatsAppSession } from "@wareflow/db";

function toResponse(row: WhatsAppSession | undefined): WhatsAppSessionResponse {
  return {
    sessionName: row?.sessionName ?? "WareFlow WhatsApp",
    phoneNumber: row?.phoneNumber ?? null,
    connectedName: row?.connectedName ?? null,
    profilePictureUrl: row?.profilePictureUrl ?? null,
    status: (row?.status as WhatsAppConnectionStatus | undefined) ?? "disconnected",
    lastConnectedAt: row?.lastConnectedAt?.toISOString() ?? null,
  };
}

export async function getWhatsAppSession(): Promise<WhatsAppSessionResponse> {
  const row = await findWhatsAppSession();
  return toResponse(row);
}

export async function connectWhatsApp(): Promise<WhatsAppSessionResponse> {
  const existing = await findWhatsAppSession();

  if (existing) {
    const liveState = await evolutionApiService.getConnectionState(await whatsappInstanceName());
    if (liveState === "connected") {
      throw new ConflictError(
        "A WhatsApp session is already connected. Disconnect first to reconnect.",
      );
    }
  }

  await evolutionApiService.createInstance(await whatsappInstanceName());

  if (!existing) {
    await createWhatsAppSession();
  }
  const row = await updateWhatsAppSession({ status: "connecting" });

  return toResponse(row);
}

export async function disconnectWhatsApp(): Promise<WhatsAppSessionResponse> {
  const existing = await findWhatsAppSession();
  if (!existing) {
    throw new NotFoundError("WhatsApp session", "current");
  }

  await evolutionApiService.logout(await whatsappInstanceName());

  const row = await updateWhatsAppSession({
    status: "disconnected",
    phoneNumber: null,
    connectedName: null,
    profilePictureUrl: null,
  });

  return toResponse(row);
}

export async function getWhatsAppQr(): Promise<WhatsAppQrResponse> {
  const existing = await findWhatsAppSession();
  if (!existing) {
    throw new BadRequestError("No WhatsApp session in progress — call connect first.");
  }

  return evolutionApiService.getQrCode(await whatsappInstanceName());
}

export async function pollWhatsAppStatus(): Promise<WhatsAppSessionResponse> {
  const existing = await findWhatsAppSession();
  if (!existing) {
    return toResponse(undefined);
  }

  const liveState = await evolutionApiService.getConnectionState(await whatsappInstanceName());

  if (liveState === "connected") {
    if (existing.status !== "connected") {
      const profile = await evolutionApiService.getInstanceProfile(await whatsappInstanceName());
      const updated = await updateWhatsAppSession({
        status: "connected",
        phoneNumber: profile?.phoneNumber ?? null,
        connectedName: profile?.profileName ?? null,
        profilePictureUrl: profile?.profilePictureUrl ?? null,
        lastConnectedAt: new Date(),
      });
      return toResponse(updated);
    }
    return toResponse(existing);
  }

  // Evolution reports "connecting" both while waiting for a QR scan and immediately after
  // instance creation — from the UI's perspective both mean "waiting for QR scan".
  const nextStatus = liveState === "connecting" ? "qr_pending" : liveState;
  if (nextStatus === existing.status) {
    return toResponse(existing);
  }

  const updated = await updateWhatsAppSession({ status: nextStatus });
  return toResponse(updated);
}

export async function regenerateWhatsAppQr(): Promise<WhatsAppQrResponse> {
  const existing = await findWhatsAppSession();
  if (!existing) {
    throw new BadRequestError("No WhatsApp session in progress — call connect first.");
  }

  const qr = await evolutionApiService.getQrCode(await whatsappInstanceName());

  if (existing.status !== "connected") {
    await updateWhatsAppSession({ status: "qr_pending" });
  }

  return qr;
}
