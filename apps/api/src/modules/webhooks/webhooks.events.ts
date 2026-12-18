/**
 * Registry of webhook events the system can emit.
 *
 * This is the single extension point for webhooks: to support a new event,
 * add an entry here and call `dispatchWebhookEvent(<id>, payload)` from the
 * relevant service. The API validates subscriptions against this list and the
 * frontend renders exactly these options via `GET /api/webhooks/events`.
 */
export interface WebhookEventDefinition {
  id: string;
  label: string;
  group: string;
}

export const UNIT_EVENTS = {
  created: "unit.created",
  updated: "unit.updated",
  deleted: "unit.deleted",
} as const;

export const UNIT_CATEGORY_EVENTS = {
  created: "unit_category.created",
  updated: "unit_category.updated",
  deleted: "unit_category.deleted",
} as const;

export const PRODUCT_TYPE_EVENTS = {
  created: "product_type.created",
  updated: "product_type.updated",
  deleted: "product_type.deleted",
} as const;

export const WEBHOOK_EVENTS: readonly WebhookEventDefinition[] = [
  { id: UNIT_EVENTS.created, label: "Unit Created", group: "Units" },
  { id: UNIT_EVENTS.updated, label: "Unit Updated", group: "Units" },
  { id: UNIT_EVENTS.deleted, label: "Unit Deleted", group: "Units" },
  { id: UNIT_CATEGORY_EVENTS.created, label: "Unit Category Created", group: "Unit Categories" },
  { id: UNIT_CATEGORY_EVENTS.updated, label: "Unit Category Updated", group: "Unit Categories" },
  { id: UNIT_CATEGORY_EVENTS.deleted, label: "Unit Category Deleted", group: "Unit Categories" },
  { id: PRODUCT_TYPE_EVENTS.created, label: "Product Type Created", group: "Product Types" },
  { id: PRODUCT_TYPE_EVENTS.updated, label: "Product Type Updated", group: "Product Types" },
  { id: PRODUCT_TYPE_EVENTS.deleted, label: "Product Type Deleted", group: "Product Types" },
];

const REGISTERED_EVENT_IDS = new Set(WEBHOOK_EVENTS.map((event) => event.id));

export function isRegisteredEvent(eventId: string): boolean {
  return REGISTERED_EVENT_IDS.has(eventId);
}

export function listWebhookEvents(): readonly WebhookEventDefinition[] {
  return WEBHOOK_EVENTS;
}
