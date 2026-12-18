export type WhatsAppConnectionStatus =
  "disconnected" | "connecting" | "qr_pending" | "connected" | "session_expired";

export interface WhatsAppSession {
  sessionName: string;
  phoneNumber: string | null;
  connectedName: string | null;
  profilePictureUrl: string | null;
  status: WhatsAppConnectionStatus;
  lastConnectedAt: string | null;
}

export interface WhatsAppQrCode {
  qrCode: string | null;
  pairingCode: string | null;
}
