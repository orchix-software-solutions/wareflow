"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Upload, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import {
  useCreateSupplier,
  useUpdateSupplier,
  useDeleteDocument,
  suppliersKeys,
} from "@/hooks/suppliers";
import { useIdConfiguration } from "@/hooks/id-configurations";
import { apiClient } from "@/services/api-client";
import type { SupplierDocument } from "@/types/supplier";

const PAYMENT_TERMS = [
  { label: "Due on Receipt", value: "due_on_receipt" },
  { label: "Net 15", value: "net_15" },
  { label: "Net 30", value: "net_30" },
  { label: "Net 45", value: "net_45" },
  { label: "Net 60", value: "net_60" },
];

const supplierFormSchema = z.object({
  name: z.string().min(1, "Supplier name is required").max(200, "Keep it under 200 characters"),
  contactPerson: z.string().max(200, "Keep it under 200 characters").optional(),
  email: z.string().email("Enter a valid email address").optional().or(z.literal("")),
  phone: z.string().max(50, "Keep it under 50 characters").optional(),
  website: z
    .string()
    .trim()
    .max(200, "Keep it under 200 characters")
    .optional()
    .refine((v) => !v || /^https?:\/\/.+/i.test(v), "Enter a valid URL (http/https)"),
  taxId: z.string().max(100, "Keep it under 100 characters").optional(),
  paymentTerms: z.string().min(1, "Payment terms are required"),
  addressLine1: z.string().max(255, "Keep it under 255 characters").optional(),
  addressLine2: z.string().max(255, "Keep it under 255 characters").optional(),
  city: z.string().max(100, "Keep it under 100 characters").optional(),
  state: z.string().max(100, "Keep it under 100 characters").optional(),
  country: z.string().max(100, "Keep it under 100 characters").optional(),
  postalCode: z.string().max(20, "Keep it under 20 characters").optional(),
  notes: z.string().max(2000, "Keep it under 2000 characters").optional(),
  isActive: z.boolean(),
});

export type SupplierFormValues = z.infer<typeof supplierFormSchema>;

interface PendingDoc {
  id: string;
  name: string;
  type: string;
  size: string;
  file: File;
}

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

const ACCEPTED = ".pdf,.doc,.docx,.png,.jpg,.jpeg";

interface SupplierFormProps {
  mode: "create" | "edit";
  supplierId?: string;
  supplierCode?: string;
  existingDocuments?: SupplierDocument[];
  defaultValues?: Partial<SupplierFormValues>;
}

export function SupplierForm({
  mode,
  supplierId,
  supplierCode,
  existingDocuments = [],
  defaultValues,
}: SupplierFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const createSupplier = useCreateSupplier();
  const updateSupplier = useUpdateSupplier(supplierId ?? "");
  const deleteDocument = useDeleteDocument(supplierId ?? "");
  const { data: idConfig } = useIdConfiguration("suppliers");

  const [pendingDocs, setPendingDocs] = useState<PendingDoc[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function addFiles(files: FileList | null) {
    if (!files) return;
    const next: PendingDoc[] = Array.from(files).map((f) => ({
      id: `${f.name}-${f.size}-${Date.now()}`,
      name: f.name,
      type: f.name.split(".").pop()?.toUpperCase() ?? "FILE",
      size: formatSize(f.size),
      file: f,
    }));
    setPendingDocs((prev) => [...prev, ...next]);
  }

  function removePending(id: string) {
    setPendingDocs((prev) => prev.filter((d) => d.id !== id));
  }

  async function handleDeleteExisting(docId: string) {
    try {
      await deleteDocument.mutateAsync(docId);
      toast.success({ title: "Document Removed", description: "The document has been deleted." });
    } catch {
      toast.error({ title: "Could Not Remove Document", description: "Please try again." });
    }
  }

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierFormSchema),
    defaultValues: {
      name: "",
      contactPerson: "",
      email: "",
      phone: "",
      website: "",
      taxId: "",
      paymentTerms: "net_30",
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "",
      country: "",
      postalCode: "",
      notes: "",
      isActive: true,
      ...defaultValues,
    },
  });

  const onSubmit = async (values: SupplierFormValues) => {
    const payload = {
      name: values.name.trim(),
      contactPerson: values.contactPerson?.trim() || null,
      email: values.email?.trim() || null,
      phone: values.phone?.trim() || null,
      website: values.website?.trim() || null,
      taxId: values.taxId?.trim() || null,
      paymentTerms: values.paymentTerms,
      addressLine1: values.addressLine1?.trim() || null,
      addressLine2: values.addressLine2?.trim() || null,
      city: values.city?.trim() || null,
      state: values.state?.trim() || null,
      country: values.country?.trim() || null,
      postalCode: values.postalCode?.trim() || null,
      notes: values.notes?.trim() || null,
      isActive: values.isActive,
    };

    try {
      const targetId =
        mode === "create" ? (await createSupplier.mutateAsync(payload)).id : (supplierId as string);
      if (mode === "edit") await updateSupplier.mutateAsync(payload);

      const failed: string[] = [];
      for (const doc of pendingDocs) {
        try {
          const form = new FormData();
          form.append("file", doc.file);
          await apiClient.postForm(`/purchases/suppliers/${targetId}/documents`, form);
        } catch {
          failed.push(doc.name);
        }
      }

      queryClient.invalidateQueries({ queryKey: suppliersKeys.detail(targetId) });
      queryClient.invalidateQueries({ queryKey: suppliersKeys.all });

      if (failed.length > 0) {
        toast.error({
          title: "Some Documents Failed to Upload",
          description: `Saved the supplier, but couldn't upload: ${failed.join(", ")}.`,
        });
      } else {
        toast.success({
          title: mode === "create" ? "Supplier Created" : "Supplier Updated",
          description:
            mode === "create" ? "The supplier has been saved." : "Changes have been saved.",
        });
      }
      router.push("/dashboard/purchases/suppliers");
    } catch (error) {
      toast.error({
        title: mode === "create" ? "Could Not Create Supplier" : "Could Not Update Supplier",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const codePreview =
    mode === "create"
      ? idConfig?.isEnabled
        ? idConfig.preview
        : "SUP-AUTO"
      : (supplierCode ?? "—");

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex max-w-3xl flex-col gap-5">
      {/* Card 1: Supplier Information */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Supplier Information</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Basic contact and identification details for this supplier.
        </p>

        <div className="mt-5 flex flex-col gap-5">
          <Input
            label="Supplier ID"
            value={codePreview}
            disabled
            hint={mode === "create" ? "Auto-generated" : undefined}
          />

          <Input
            label="Supplier Name"
            placeholder="e.g. TechParts Global"
            required
            error={errors.name?.message}
            {...register("name")}
          />

          <Input
            label="Contact Person"
            placeholder="e.g. James Walker"
            error={errors.contactPerson?.message}
            {...register("contactPerson")}
          />

          <Input
            label="Email"
            type="email"
            placeholder="e.g. contact@supplier.com"
            error={errors.email?.message}
            {...register("email")}
          />

          <Input
            label="Phone"
            type="tel"
            placeholder="+1 555 000 0000"
            error={errors.phone?.message}
            {...register("phone")}
          />

          <Input
            label="Website"
            placeholder="https://example.com"
            error={errors.website?.message}
            {...register("website")}
          />

          <Controller
            control={control}
            name="isActive"
            render={({ field }) => (
              <Switch
                checked={field.value}
                onChange={field.onChange}
                label="Active"
                hint="Inactive suppliers cannot receive new purchase orders."
              />
            )}
          />
        </div>
      </Card>

      {/* Card 2: Business Information */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Business Information</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Tax and payment details for this supplier.
        </p>

        <div className="mt-5 flex flex-col gap-5">
          <Input
            label="Tax ID / GST Number"
            placeholder="e.g. TX-88201"
            error={errors.taxId?.message}
            {...register("taxId")}
          />

          <Controller
            control={control}
            name="paymentTerms"
            render={({ field }) => (
              <Select
                label="Payment Terms"
                options={PAYMENT_TERMS}
                value={field.value}
                onValueChange={field.onChange}
                placeholder="Select payment terms"
                error={errors.paymentTerms?.message}
                required
              />
            )}
          />
        </div>
      </Card>

      {/* Card 3: Address */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Address</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Physical or mailing address for this supplier.
        </p>

        <div className="mt-5 flex flex-col gap-5">
          <Input
            label="Address Line 1"
            placeholder="e.g. 120 Industrial Ave"
            error={errors.addressLine1?.message}
            {...register("addressLine1")}
          />

          <Input
            label="Address Line 2"
            placeholder="e.g. Suite 3"
            hint="Optional"
            error={errors.addressLine2?.message}
            {...register("addressLine2")}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="City"
              placeholder="e.g. Chicago"
              error={errors.city?.message}
              {...register("city")}
            />
            <Input
              label="State / Province"
              placeholder="e.g. IL"
              error={errors.state?.message}
              {...register("state")}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Country"
              placeholder="e.g. United States"
              error={errors.country?.message}
              {...register("country")}
            />
            <Input
              label="Postal / ZIP Code"
              placeholder="e.g. 60601"
              error={errors.postalCode?.message}
              {...register("postalCode")}
            />
          </div>
        </div>
      </Card>

      {/* Card 4: Documents */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Documents</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Upload supplier documents such as certificates, licenses, and agreements.
        </p>

        <div className="mt-5 flex flex-col gap-4">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ACCEPTED}
            className="hidden"
            onChange={(e) => addFiles(e.target.files)}
          />

          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => e.key === "Enter" && fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              addFiles(e.dataTransfer.files);
            }}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed py-8 text-center transition-colors",
              isDragging
                ? "border-brand-400 bg-brand-50"
                : "border-slate-200 bg-slate-50 hover:border-brand-300 hover:bg-brand-50",
            )}
          >
            <Upload
              className={cn(
                "h-6 w-6 transition-colors",
                isDragging ? "text-brand-500" : "text-slate-400",
              )}
            />
            <p className="text-[13px] font-medium text-slate-700">
              Click to upload or drag and drop
            </p>
            <p className="text-[12px] text-slate-400">PDF, DOC, DOCX, PNG, JPG up to 10MB</p>
          </div>

          {/* Existing documents (edit mode) */}
          {existingDocuments.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-4 py-2.5 text-left font-medium text-slate-600">File Name</th>
                    <th className="px-4 py-2.5 text-right font-medium text-slate-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {existingDocuments.map((doc) => (
                    <tr key={doc.id} className="border-b border-slate-100 last:border-0">
                      <td className="px-4 py-2.5 text-slate-900">{doc.fileName}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteExisting(doc.id)}
                          className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
                          aria-label="Remove document"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pending (new) uploads */}
          {pendingDocs.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-4 py-2.5 text-left font-medium text-slate-600">File Name</th>
                    <th className="px-4 py-2.5 text-left font-medium text-slate-600">Type</th>
                    <th className="px-4 py-2.5 text-left font-medium text-slate-600">Size</th>
                    <th className="px-4 py-2.5 text-right font-medium text-slate-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingDocs.map((doc) => (
                    <tr key={doc.id} className="border-b border-slate-100 last:border-0">
                      <td className="px-4 py-2.5 text-slate-900">{doc.name}</td>
                      <td className="px-4 py-2.5 text-slate-500">{doc.type}</td>
                      <td className="px-4 py-2.5 text-slate-500">{doc.size}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => removePending(doc.id)}
                          className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
                          aria-label="Remove document"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      {/* Card 5: Notes */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Notes</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Internal notes and additional context for this supplier.
        </p>

        <div className="mt-5">
          <Textarea
            label="Internal Notes"
            placeholder="Add internal notes about this supplier..."
            rows={4}
            hint="Only visible to your team."
            error={errors.notes?.message}
            {...register("notes")}
          />
        </div>
      </Card>

      {/* Actions */}
      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/purchases/suppliers")}
        >
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          Save Supplier
        </Button>
      </div>
    </form>
  );
}
