import type { WhatsAppConnectionStatus } from "@/infra";

export interface WhatsAppSessionResponse {
  sessionName: string;
  phoneNumber: string | null;
  connectedName: string | null;
  profilePictureUrl: string | null;
  status: WhatsAppConnectionStatus;
  lastConnectedAt: string | null;
}

export interface WhatsAppQrResponse {
  qrCode: string | null;
  pairingCode: string | null;
}
