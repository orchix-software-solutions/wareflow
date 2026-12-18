import type { LucideIcon } from "lucide-react";
import type { Permission } from "@wareflow/shared";

export type NavChildType = "link" | "action" | "separator";

export interface NavChild {
  label: string;
  type?: NavChildType; // default: "link"
  href?: string; // required for "link", unused for "action"/"separator"
  permission?: Permission; // hidden when the user lacks it
}

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  permission?: Permission;
  children?: NavChild[];
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

export interface SidebarConfig {
  groups: NavGroup[];
}
