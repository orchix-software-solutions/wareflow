export type WebhookStatus = "active" | "inactive";
export type WebhookMethod = "POST" | "PUT" | "PATCH";
export type WebhookContentType = "json" | "form";
export type WebhookDeliveryStatus = "success" | "failed" | "pending";

export interface WebhookDelivery {
  id: string;
  event: string;
  statusCode: number | null;
  responseTime: number;
  deliveredAt: string;
  status: WebhookDeliveryStatus;
}

export interface Webhook {
  id: string;
  name: string;
  url: string;
  description: string;
  events: string[];
  method: WebhookMethod;
  contentType: WebhookContentType;
  timeout: number;
  retryAttempts: number;
  enableSignature: boolean;
  secretKey: string;
  headerName: string;
  status: WebhookStatus;
  lastDelivery: string | null;
  lastResponseCode: number | null;
  createdAt: string;
  updatedAt: string;
  deliveries: WebhookDelivery[];
}

export interface WebhookEvent {
  id: string;
  label: string;
  group: string;
}

export interface WebhookListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedWebhooks {
  data: Webhook[];
  meta: WebhookListMeta;
}

export interface WebhookListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: WebhookStatus;
  events?: string[];
  sortby?: string;
  order?: "asc" | "desc";
}

export interface CreateWebhookPayload {
  name: string;
  url: string;
  description?: string | null;
  events: string[];
  method: WebhookMethod;
  contentType: WebhookContentType;
  timeout: number;
  retryAttempts: number;
  enableSignature: boolean;
  secretKey: string;
  headerName: string;
  status: WebhookStatus;
}

export type UpdateWebhookPayload = Partial<CreateWebhookPayload>;
