/** A single delivery attempt as exposed to API consumers. */
export interface WebhookDeliveryResponse {
  id: string;
  event: string;
  statusCode: number | null;
  responseTime: number;
  deliveredAt: string;
  status: "success" | "failed";
}

/** A webhook as exposed to API consumers — matches the web `Webhook` type. */
export interface WebhookResponse {
  id: string;
  name: string;
  url: string;
  description: string;
  events: string[];
  method: "POST" | "PUT" | "PATCH";
  contentType: "json" | "form";
  timeout: number;
  retryAttempts: number;
  enableSignature: boolean;
  secretKey: string;
  headerName: string;
  status: "active" | "inactive";
  lastDelivery: string | null;
  lastResponseCode: number | null;
  createdAt: string;
  updatedAt: string;
  deliveries: WebhookDeliveryResponse[];
}
