"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pencil, Trash2, ListTree, Upload } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { OptionToggle } from "@/components/ui/option-toggle";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { ITEM_CATEGORY_LABELS, type ItemCategory } from "@/types/product";
import {
  useCreateSpecificationTemplate,
  useUpdateSpecificationTemplate,
} from "@/hooks/specification-templates";
import type {
  CreateSpecificationTemplatePayload,
  ImportSpecificationFieldPayload,
  SpecificationFieldPayload,
} from "@/types/specification-template";
import { FieldEditorDialog, DATA_TYPE_LABELS, type SpecFieldDraft } from "./field-editor-dialog";
import { ImportSpecificationFieldsDialog } from "./import-specification-fields-dialog";

const formSchema = z.object({
  name: z.string().min(1, "Template name is required").max(150, "Keep it under 150 characters"),
  description: z.string().max(500, "Keep it under 500 characters").optional(),
  itemCategory: z
    .enum(["raw_material", "semi_finished_good", "finished_good", "consumable", ""])
    .optional(),
  status: z.enum(["active", "inactive"]),
});

export type SpecificationTemplateFormValues = z.infer<typeof formSchema>;

const ITEM_CATEGORY_OPTIONS = [
  { label: "Any module", value: "" },
  ...(Object.entries(ITEM_CATEGORY_LABELS) as [ItemCategory, string][]).map(([value, label]) => ({
    value,
    label,
  })),
];

interface SpecificationTemplateFormProps {
  mode: "create" | "edit";
  templateId?: string;
  defaultValues?: Partial<SpecificationTemplateFormValues>;
  defaultFields?: SpecFieldDraft[];
}

function toFieldPayload(field: SpecFieldDraft, index: number): SpecificationFieldPayload {
  const isNumeric = field.dataType === "number" || field.dataType === "decimal";
  return {
    fieldName: field.fieldName,
    dataType: field.dataType,
    required: field.required,
    placeholder: field.placeholder || null,
    defaultValue: field.defaultValue || null,
    dropdownOptions: field.dataType === "dropdown" ? field.dropdownOptions : undefined,
    sortOrder: field.sortOrder ?? index,
    unitCategoryId: isNumeric ? field.unitCategoryId : null,
    defaultUnitId: isNumeric ? field.defaultUnitId : null,
    allowUnitChange: field.allowUnitChange,
    minValue: isNumeric && field.minValue.trim() !== "" ? Number(field.minValue) : null,
    maxValue: isNumeric && field.maxValue.trim() !== "" ? Number(field.maxValue) : null,
  };
}

export function SpecificationTemplateForm({
  mode,
  templateId,
  defaultValues,
  defaultFields = [],
}: SpecificationTemplateFormProps) {
  const router = useRouter();
  const createTemplate = useCreateSpecificationTemplate();
  const updateTemplate = useUpdateSpecificationTemplate(templateId ?? "");

  const [fields, setFields] = useState<SpecFieldDraft[]>(defaultFields);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  /** Appends imported fields to the local builder, assigning sort order where the file omitted it. */
  const handleImportedFields = useCallback((imported: ImportSpecificationFieldPayload[]) => {
    setFields((prev) => {
      let nextSort = prev.length ? Math.max(...prev.map((f) => f.sortOrder)) + 1 : 0;
      const drafts: SpecFieldDraft[] = imported.map((f) => ({
        fieldName: f.fieldName,
        dataType: f.dataType,
        required: f.required,
        placeholder: f.placeholder ?? "",
        defaultValue: f.defaultValue ?? "",
        dropdownOptions: f.dropdownOptions ?? [],
        sortOrder: f.sortOrder ?? nextSort++,
        unitCategoryId: f.unitCategoryId ?? null,
        defaultUnitId: f.defaultUnitId ?? null,
        allowUnitChange: f.allowUnitChange ?? true,
        minValue: f.minValue != null ? String(f.minValue) : "",
        maxValue: f.maxValue != null ? String(f.maxValue) : "",
      }));
      return [...prev, ...drafts];
    });
    toast.success({
      title: "Fields Imported",
      description: `${imported.length} field${imported.length === 1 ? "" : "s"} added to the builder. Save the template to keep them.`,
    });
  }, []);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SpecificationTemplateFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      itemCategory: "",
      status: "active",
      ...defaultValues,
    },
  });

  const openAddField = () => {
    setEditingIndex(null);
    setDialogOpen(true);
  };

  const openEditField = (index: number) => {
    setEditingIndex(index);
    setDialogOpen(true);
  };

  const handleSaveField = (field: SpecFieldDraft) => {
    setFields((prev) =>
      editingIndex === null
        ? [...prev, field]
        : prev.map((f, i) => (i === editingIndex ? field : f)),
    );
  };

  const removeField = (index: number) => {
    setFields((prev) => prev.filter((_, i) => i !== index));
  };

  const nextSortOrder = fields.length ? Math.max(...fields.map((f) => f.sortOrder)) + 1 : 0;

  const sortedFields = [...fields].sort((a, b) => a.sortOrder - b.sortOrder);

  const onSubmit = async (values: SpecificationTemplateFormValues) => {
    const payload: CreateSpecificationTemplatePayload = {
      name: values.name.trim(),
      description: values.description?.trim() || null,
      itemCategory: values.itemCategory || null,
      isActive: values.status === "active",
      fields: fields.map(toFieldPayload),
    };
    try {
      if (mode === "create") {
        await createTemplate.mutateAsync(payload);
        toast.success({
          title: "Template Created",
          description: "The specification template has been saved.",
        });
      } else {
        await updateTemplate.mutateAsync(payload);
        toast.success({
          title: "Template Updated",
          description: "Your changes have been saved.",
        });
      }
      router.push("/dashboard/products/specification-templates");
    } catch (error) {
      toast.error({
        title: mode === "create" ? "Could Not Create Template" : "Could Not Update Template",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mx-auto flex w-full max-w-3xl flex-col gap-5"
    >
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Template Information</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Give this specification template a name and description.
        </p>

        <div className="mt-5 flex flex-col gap-5">
          <Input
            label="Template Name"
            placeholder="e.g. Corrugated Box Specifications"
            required
            error={errors.name?.message}
            {...register("name")}
          />

          <Textarea
            label="Description"
            placeholder="Briefly describe what this template is used for"
            rows={3}
            error={errors.description?.message}
            {...register("description")}
          />

          <Controller
            control={control}
            name="itemCategory"
            render={({ field }) => (
              <SearchableSelect
                label="Applies to module"
                options={ITEM_CATEGORY_OPTIONS}
                value={field.value ?? ""}
                onValueChange={field.onChange}
                placeholder="Any module"
                searchPlaceholder="Search modules..."
                hint="Restrict this template to one item module, or leave as any."
              />
            )}
          />

          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <OptionToggle
                label="Status"
                options={[
                  { label: "Active", value: "active" },
                  { label: "Inactive", value: "inactive" },
                ]}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">Specification Fields</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Define the fields captured by this template.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Upload className="h-4 w-4" />}
              onClick={() => setImportOpen(true)}
            >
              Import Fields
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={openAddField}
            >
              Add Field
            </Button>
          </div>
        </div>

        {sortedFields.length === 0 ? (
          <div className="mt-5 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 py-10 text-center">
            <ListTree className="h-8 w-8 text-slate-300" />
            <p className="mt-2 text-[14px] font-medium text-slate-900">No fields yet</p>
            <p className="text-[13px] text-slate-500">
              Add your first specification field to get started.
            </p>
          </div>
        ) : (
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
                    Sort Order
                  </th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedFields.map((field) => {
                  const index = fields.indexOf(field);
                  return (
                    <tr key={index} className="border-b border-slate-100 last:border-0">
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
                      <td className="px-4 py-3 text-[14px] text-slate-600">{field.sortOrder}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Edit field"
                            onClick={() => openEditField(index)}
                          >
                            <Pencil className="h-4 w-4 text-slate-500" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Delete field"
                            onClick={() => removeField(index)}
                          >
                            <Trash2 className="h-4 w-4 text-slate-500" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/products/specification-templates")}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          isLoading={isSubmitting || createTemplate.isPending || updateTemplate.isPending}
        >
          {mode === "create" ? "Save Template" : "Update Template"}
        </Button>
      </div>

      <FieldEditorDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialField={editingIndex === null ? null : (fields[editingIndex] ?? null)}
        nextSortOrder={nextSortOrder}
        onSave={handleSaveField}
      />

      <ImportSpecificationFieldsDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onImportLocal={handleImportedFields}
      />
    </form>
  );
}
