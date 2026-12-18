"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { RoleEditor } from "../../_components/role-editor";

export default function CreateRolePage() {
  usePageHeader("New Role", "Choose what this role can do.");
  useSeo("New Role", "Create a role.");
  return <RoleEditor />;
}
