"use client";

import { Can } from "@/components/common/can";
import { use, useMemo, useState } from "react";
import { useRouter, notFound } from "next/navigation";
import { ArrowLeft, Pencil, Upload, Download } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useSpecificationTemplate, useActiveUnits } from "@/hooks/specification-templates";
import { useUnitCategories } from "@/hooks/unit-categories";
import {
  DATA_TYPE_LABELS,
  ImportSpecificationFieldsDialog,
  exportSpecificationFieldsCsv,
} from "@/components/products/specification-templates";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { DateTimeCell } from "@/components/common/date-time-cell";

function DetailField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 text-[14px] text-slate-900">{value}</dd>
    </div>
  );
}

export default function ViewSpecificationTemplatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [importOpen, setImportOpen] = useState(false);
  const { data: template, isLoading, isError } = useSpecificationTemplate(id);
  const { data: categoriesPage } = useUnitCategories({
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const { data: activeUnits = [] } = useActiveUnits(Boolean(template));

  const categoryNameById = useMemo(
    () => new Map((categoriesPage?.data ?? []).map((c) => [c.id, c.name])),
    [categoriesPage],
  );
  const unitNameById = useMemo(
    () => new Map(activeUnits.map((u) => [u.id, u.name])),
    [activeUnits],
  );

  usePageHeader(template?.name ?? "Specification Template", "Specification template details.");
  useSeo(template?.name ?? "Specification Template", "View this specification template.");

  if (isError) notFound();

  const sortedFields = template
    ? [...template.fields].sort((a, b) => a.sortOrder - b.sortOrder)
    : [];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => router.push("/dashboard/products/specification-templates")}
        >
          Back
        </Button>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={() =>
              template &&
              exportSpecificationFieldsCsv(
                template.name,
                template.fields,
                categoryNameById,
                unitNameById,
              )
            }
            disabled={!template || template.fields.length === 0}
          >
            Export Fields
          </Button>
          <Button
            variant="outline"
            leftIcon={<Upload className="h-4 w-4" />}
            onClick={() => setImportOpen(true)}
            disabled={!template}
          >
            Import Fields
          </Button>
          <Can permission="products.edit">
            <Button
              leftIcon={<Pencil className="h-4 w-4" />}
              onClick={() => router.push(`/dashboard/products/specification-templates/${id}/edit`)}
              disabled={!template}
            >
              Edit Template
            </Button>
          </Can>
        </div>
      </div>

      {template && (
        <ImportSpecificationFieldsDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          templateId={template.id}
        />
      )}

      <Card className="max-w-3xl p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Template Information</h2>
        {isLoading || !template ? (
          <p className="mt-5 text-[14px] text-slate-500">Loading template…</p>
        ) : (
          <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <DetailField label="Template Name" value={template.name} />
            <DetailField label="Status" value={<StatusBadge status={template.status} />} />
            <DetailField label="Total Fields" value={template.totalFields} />
            <DetailField label="Created At" value={<DateTimeCell date={template.createdAt} />} />
            <DetailField label="Updated At" value={<DateTimeCell date={template.updatedAt} />} />
            <div className="sm:col-span-2">
              <DetailField label="Description" value={template.description || "—"} />
            </div>
          </dl>
        )}
      </Card>

      {template && sortedFields.length > 0 && (
        <Card className="max-w-3xl p-6">
          <h2 className="text-[15px] font-semibold text-slate-900">Specification Fields</h2>
          <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAFC]">
                  <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                    Field Name
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                    Data Type
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                    Required
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                    Options
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedFields.map((field) => (
                  <tr key={field.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3 text-[14px] font-medium text-slate-900">
                      {field.fieldName}
                    </td>
                    <td className="px-4 py-3 text-[14px] text-slate-600">
                      {DATA_TYPE_LABELS[field.dataType]}
                    </td>
                    <td className="px-4 py-3">
                      {field.required ? (
                        <Badge variant="success">Required</Badge>
                      ) : (
                        <span className="text-[13px] text-slate-400">Optional</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[14px] text-slate-600">
                      {field.dataType === "dropdown" && field.dropdownOptions?.length
                        ? field.dropdownOptions.join(", ")
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
