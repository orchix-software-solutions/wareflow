"use client";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Switch } from "@/components/ui/switch";
import { EmptyState } from "@/components/common/empty-state";
import {
  useSpecificationTemplates,
  useSpecificationTemplate,
} from "@/hooks/specification-templates";
import type { SpecificationTemplateField } from "@/types/specification-template";
import type { ItemCategory } from "@/types/product";

const formatLabel = (name: string) =>
  name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

interface Props {
  selectedTemplateId: string | null;
  onTemplateChange: (templateId: string | null) => void;
  specsData: Record<string, string>;
  onChange: (data: Record<string, string>) => void;
  /** Restrict pickable templates to these ids (from the product type's config). Empty = allow all. */
  allowedTemplateIds?: string[];
  /** Whether picking a template is mandatory for this product type. */
  required?: boolean;
  /** Item module: restrict templates to this category (tagged + untagged) via the API. */
  itemCategory?: ItemCategory;
  /** Per-field validation errors (e.g. numeric value outside the template's Min/Max), keyed by fieldName. */
  specErrors?: Record<string, string>;
}

function SpecField({
  field,
  value,
  onChange,
  error,
}: {
  field: SpecificationTemplateField;
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  if (field.dataType === "boolean") {
    return (
      <div>
        <label className="mb-1.5 block text-[13px] font-medium text-slate-900">
          {formatLabel(field.fieldName)}
          {field.required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
        <Switch
          checked={value === "true"}
          onChange={(checked) => onChange(checked ? "true" : "false")}
          label={value === "true" ? "Yes" : "No"}
        />
      </div>
    );
  }

  if (field.dataType === "dropdown" && field.dropdownOptions) {
    return (
      <SearchableSelect
        label={formatLabel(field.fieldName)}
        required={field.required}
        options={field.dropdownOptions.map((o) => ({ label: o, value: o }))}
        value={value}
        onValueChange={onChange}
        placeholder={field.placeholder ?? `Select ${field.fieldName}`}
        searchPlaceholder={`Search ${field.fieldName}...`}
      />
    );
  }

  const isNumeric = field.dataType === "number" || field.dataType === "decimal";
  const inputType = isNumeric ? "number" : field.dataType === "date" ? "date" : "text";
  const rangeHint =
    isNumeric && field.minValue != null && field.maxValue != null
      ? `Allowed ${field.minValue}–${field.maxValue}`
      : isNumeric && field.minValue != null
        ? `Min ${field.minValue}`
        : isNumeric && field.maxValue != null
          ? `Max ${field.maxValue}`
          : undefined;

  return (
    <Input
      type={inputType}
      label={formatLabel(field.fieldName)}
      required={field.required}
      placeholder={field.placeholder ?? ""}
      hint={rangeHint}
      error={error}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function Step2Specifications({
  selectedTemplateId,
  onTemplateChange,
  specsData,
  onChange,
  allowedTemplateIds = [],
  required = false,
  itemCategory,
  specErrors = {},
}: Props) {
  const { data: templatesPage, isLoading } = useSpecificationTemplates({
    limit: 100,
    status: "active",
    itemCategory,
  });
  const { data: activeTemplate, isLoading: isLoadingTemplate } = useSpecificationTemplate(
    selectedTemplateId ?? undefined,
  );

  const templates = templatesPage?.data ?? [];
  // Restrict to the product type's allowed templates when configured (empty = all).
  const allowed = new Set(allowedTemplateIds);
  const templateOptions = templates
    .filter((t) => allowed.size === 0 || allowed.has(t.id))
    .map((t) => ({ label: t.name, value: t.id }));

  const handleTemplateChange = (id: string) => {
    onTemplateChange(id || null);
    onChange({});
  };

  const handleFieldChange = (fieldName: string, value: string) => {
    onChange({ ...specsData, [fieldName]: value });
  };

  return (
    <Card className="p-6">
      <h2 className="text-[15px] font-semibold text-slate-900">Specifications</h2>
      <p className="mt-0.5 text-[13px] text-slate-500">
        Select a specification template then fill in the fields.
      </p>

      <div className="mt-5">
        <SearchableSelect
          label="Specification Template"
          required={required}
          options={templateOptions}
          value={selectedTemplateId ?? ""}
          onValueChange={handleTemplateChange}
          placeholder={isLoading ? "Loading templates…" : "Select a template"}
          searchPlaceholder="Search templates..."
        />
      </div>

      {selectedTemplateId && isLoadingTemplate && (
        <p className="mt-4 text-[13px] text-slate-400">Loading fields…</p>
      )}

      {activeTemplate && activeTemplate.fields.length === 0 && (
        <div className="mt-6">
          <EmptyState
            title="No fields in this template"
            description="This specification template has no fields defined yet."
          />
        </div>
      )}

      {activeTemplate && activeTemplate.fields.length > 0 && (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {activeTemplate.fields
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((field) => (
              <SpecField
                key={field.id}
                field={field}
                value={specsData[field.fieldName] ?? field.defaultValue ?? ""}
                onChange={(v) => handleFieldChange(field.fieldName, v)}
                error={specErrors[field.fieldName]}
              />
            ))}
        </div>
      )}

      {!selectedTemplateId && !isLoading && templates.length === 0 && (
        <div className="mt-6">
          <EmptyState
            title="No specification templates"
            description="Create a specification template in the Specification Templates module first."
          />
        </div>
      )}
    </Card>
  );
}
