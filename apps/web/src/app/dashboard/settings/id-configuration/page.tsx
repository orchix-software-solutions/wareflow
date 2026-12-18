"use client";

import { useRouter } from "next/navigation";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { useIdConfigurations } from "@/hooks/id-configurations";
import type { IdModuleName } from "@/types/id-configuration";

const MODULE_LABELS: Record<IdModuleName, string> = {
  units: "Units",
  unit_categories: "Unit Categories",
  product_types: "Product Types",
  products: "Products",
  suppliers: "Suppliers",
  purchase_orders: "Purchase Orders",
  raw_materials: "Raw Materials",
  semi_finished_goods: "Semi-Finished Goods",
  finished_goods: "Finished Goods",
  consumables: "Consumables",
};

export default function IdConfigurationPage() {
  usePageHeader("ID Configuration", "Configure how IDs are generated for each module.");
  useSeo("ID Configuration", "Configure auto-generated ID formats for each module.");

  const router = useRouter();
  const { data: configs, isLoading } = useIdConfigurations();

  if (isLoading && !configs) return <FullPageSpinner />;

  return (
    <div className="flex flex-col gap-5">
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="px-4 py-3 text-left text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                  Module
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                  Format Preview
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {(configs ?? []).map((config, i) => (
                <tr key={config.module} className={i !== 0 ? "border-t border-slate-100" : ""}>
                  <td className="px-4 py-3">
                    <span className="text-[14px] font-medium text-slate-900">
                      {MODULE_LABELS[config.module as IdModuleName] ?? config.module}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-[14px] font-semibold text-brand-700">
                      {config.preview}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={[
                        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium",
                        config.isEnabled
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500",
                      ].join(" ")}
                    >
                      {config.isEnabled ? "Active" : "Disabled"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        router.push(`/dashboard/settings/id-configuration/${config.module}`)
                      }
                    >
                      Configure
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
