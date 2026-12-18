import {
  LayoutDashboard,
  Package,
  Layers,
  Boxes,
  Wrench,
  Ruler,
  FileText,
  Archive,
  Warehouse,
  ShoppingCart,
  TrendingUp,
  Factory,
  // Wallet, (Finance menu is commented out below)
  Users,
  Settings,
} from "lucide-react";
import type { SidebarConfig } from "@/types/nav";

export const SIDEBAR_CONFIG: SidebarConfig = {
  groups: [
    {
      items: [
        {
          label: "Dashboard",
          href: "/dashboard",
          permission: "dashboard.view",
          icon: LayoutDashboard,
        },
        // Product catalog split into top-level modules. Raw Materials / Semi-Finished /
        // Finished / Consumables are product-type-filtered views of the single products table.
        {
          label: "Raw Materials",
          href: "/dashboard/raw-materials",
          permission: "products.view",
          icon: Package,
        },
        {
          label: "Semi-Finished Goods",
          href: "/dashboard/semi-finished-goods",
          permission: "products.view",
          icon: Layers,
        },
        {
          label: "Finished Goods",
          href: "/dashboard/finished-goods",
          permission: "products.view",
          icon: Boxes,
        },
        {
          label: "Consumables",
          href: "/dashboard/consumables",
          permission: "products.view",
          icon: Wrench,
        },
        {
          label: "Units",
          href: "/dashboard/products/units",
          permission: "products.view",
          icon: Ruler,
        },
        {
          label: "Specification Templates",
          href: "/dashboard/products/specification-templates",
          permission: "products.view",
          icon: FileText,
        },
        {
          label: "Inventory",
          href: "/dashboard/inventory",
          permission: "inventory.view",
          icon: Archive,
          children: [
            {
              label: "Stock Overview",
              href: "/dashboard/inventory/stock-overview",
              permission: "inventory.view",
            },
            {
              label: "Stock Movements",
              href: "/dashboard/inventory/stock-movements",
              permission: "inventory.view",
            },
          ],
        },
        {
          label: "Warehouses",
          href: "/dashboard/warehouses",
          permission: "warehouses.view",
          icon: Warehouse,
          children: [
            {
              label: "All Warehouses",
              href: "/dashboard/warehouses",
              permission: "warehouses.view",
            },
          ],
        },
        {
          label: "Purchases",
          href: "/dashboard/purchases",
          icon: ShoppingCart,
          children: [
            {
              label: "Purchase Orders",
              href: "/dashboard/purchases/purchase-orders",
              permission: "purchase_orders.view",
            },
            {
              label: "Goods Received",
              href: "/dashboard/purchases/goods-received",
              permission: "goods_received.view",
            },
            {
              label: "Purchase Returns",
              href: "/dashboard/purchases/returns",
              permission: "purchase_returns.view",
            },
            {
              label: "Suppliers",
              href: "/dashboard/purchases/suppliers",
              permission: "suppliers.view",
            },
          ],
        },
        {
          label: "Sales",
          href: "/dashboard/sales",
          icon: TrendingUp,
          children: [
            {
              label: "Sales Orders",
              href: "/dashboard/sales/orders",
              permission: "sales_orders.view",
            },
            {
              label: "Quotations",
              href: "/dashboard/sales/quotations",
              permission: "quotations.view",
            },
            {
              label: "Customers",
              href: "/dashboard/sales/customers",
              permission: "customers.view",
            },
          ],
        },
        {
          label: "Bill of Materials",
          href: "/dashboard/manufacturing/bom",
          permission: "bom.view",
          icon: Factory,
        },
        // Finance: hidden until the module is built (no pages or API yet).
        //         {
        //           label: "Finance",
        //           href: "/dashboard/finance",
        //           icon: Wallet,
        //           children: [
        //             { label: "Payments Received", href: "/dashboard/finance/payments-received" },
        //             { label: "Payments Made", href: "/dashboard/finance/payments-made" },
        //             { label: "Credit Notes", href: "/dashboard/finance/credit-notes" },
        //             { label: "Debit Notes", href: "/dashboard/finance/debit-notes" },
        //             { label: "GST Reports", href: "/dashboard/finance/gst-reports" },
        //           ],
        //         },
      ],
    },
    {
      items: [
        {
          label: "Users",
          href: "/dashboard/users",
          icon: Users,
          children: [
            { label: "All Users", href: "/dashboard/users", permission: "users.view" },
            { label: "Roles", href: "/dashboard/users/roles", permission: "roles.view" },
          ],
        },
        {
          label: "Settings",
          href: "/dashboard/settings",
          permission: "settings.view",
          icon: Settings,
        },
      ],
    },
  ],
};
