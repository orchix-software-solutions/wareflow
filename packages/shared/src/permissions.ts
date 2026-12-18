/**
 * RBAC permission catalog: the single source of truth for the API (enforcement) and the
 * web app (hiding what a user can't use). A permission is "<area>.<action>".
 *
 * The Owner role is implicit: it always has every permission and is never stored.
 */

export const PERMISSION_AREAS = [
  {
    key: "dashboard",
    label: "Dashboard",
    actions: ["view"],
  },
  {
    key: "products",
    label: "Products",
    description:
      "Raw materials, semi-finished and finished goods, consumables, units, product types, specification templates",
    actions: ["view", "create", "edit", "delete"],
  },
  {
    key: "inventory",
    label: "Inventory",
    description: "Stock levels and movements; adjust stock by hand or by scan",
    actions: ["view", "adjust"],
  },
  { key: "warehouses", label: "Warehouses", actions: ["view", "create", "edit", "delete"] },
  { key: "suppliers", label: "Suppliers", actions: ["view", "create", "edit", "delete"] },
  {
    key: "purchase_orders",
    label: "Purchase orders",
    actions: ["view", "create", "edit", "delete"],
  },
  { key: "goods_received", label: "Goods received", actions: ["view", "create", "edit", "delete"] },
  {
    key: "purchase_returns",
    label: "Purchase returns",
    actions: ["view", "create", "edit", "delete"],
  },
  { key: "customers", label: "Customers", actions: ["view", "create", "edit", "delete"] },
  { key: "quotations", label: "Quotations", actions: ["view", "create", "edit", "delete"] },
  {
    key: "sales_orders",
    label: "Sales orders",
    actions: ["view", "create", "edit", "delete", "deliver"],
  },
  { key: "bom", label: "Bill of materials", actions: ["view", "create", "edit", "delete"] },
  {
    key: "settings",
    label: "Settings",
    description: "Company, theme, branding, email, WhatsApp, webhooks, ID numbering, general",
    actions: ["view", "edit"],
  },
  { key: "users", label: "Users", actions: ["view", "manage"] },
  { key: "roles", label: "Roles", actions: ["view", "manage"] },
] as const;

type Area = (typeof PERMISSION_AREAS)[number];
export type Permission = {
  [A in Area as A["key"]]: `${A["key"]}.${A["actions"][number]}`;
}[Area["key"]];

export const ALL_PERMISSIONS: readonly Permission[] = PERMISSION_AREAS.flatMap((a) =>
  a.actions.map((action) => `${a.key}.${action}` as Permission),
);

export function isPermission(value: string): value is Permission {
  return (ALL_PERMISSIONS as readonly string[]).includes(value);
}

export const OWNER_ROLE_NAME = "Owner";

const all = (...areas: string[]) => ALL_PERMISSIONS.filter((p) => areas.includes(p.split(".")[0]!));
const viewOnly = ALL_PERMISSIONS.filter((p) => p.endsWith(".view"));

/** Roles every company starts with (besides Owner). Companies can edit or delete them. */
export const STARTER_ROLES: readonly {
  name: string;
  description: string;
  permissions: readonly Permission[];
}[] = [
  {
    name: "Admin",
    description: "Everything, including users, roles and settings. Cannot change Owners.",
    permissions: ALL_PERMISSIONS,
  },
  {
    name: "Manager",
    description: "All day-to-day work. No users, roles or settings.",
    permissions: [
      ...all(
        "dashboard",
        "products",
        "inventory",
        "warehouses",
        "suppliers",
        "purchase_orders",
        "goods_received",
        "purchase_returns",
        "customers",
        "quotations",
        "sales_orders",
        "bom",
      ),
      "settings.view",
    ],
  },
  {
    name: "Warehouse staff",
    description: "Receive goods, adjust stock and deliver orders.",
    permissions: [
      "dashboard.view",
      "products.view",
      "inventory.view",
      "inventory.adjust",
      "warehouses.view",
      "purchase_orders.view",
      "goods_received.view",
      "goods_received.create",
      "goods_received.edit",
      "sales_orders.view",
      "sales_orders.deliver",
      "bom.view",
    ],
  },
  {
    name: "Viewer",
    description: "Can look at everything except users, roles and settings; cannot change anything.",
    permissions: viewOnly.filter((p) => !["users.view", "roles.view", "settings.view"].includes(p)),
  },
];
