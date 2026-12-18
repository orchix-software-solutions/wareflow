"use client";

import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Save } from "lucide-react";
import { toast } from "@/lib/toast";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useCreateCustomer, useUpdateCustomer } from "@/hooks/customers";
import type { Customer } from "@/types/customer";

const customerFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  code: z.string(),
  company: z.string(),
  email: z.string().email("Invalid email").or(z.literal("")),
  phone: z.string(),
  taxId: z.string(),
  billingAddress: z.string(),
  billingCity: z.string(),
  billingState: z.string(),
  billingCountry: z.string(),
  billingPostalCode: z.string(),
  shippingAddress: z.string(),
  shippingCity: z.string(),
  shippingState: z.string(),
  shippingCountry: z.string(),
  shippingPostalCode: z.string(),
  notes: z.string(),
});

type CustomerFormValues = z.infer<typeof customerFormSchema>;

interface CustomerFormProps {
  mode: "create" | "edit";
  customer?: Customer;
}

function toDefaultValues(mode: "create" | "edit", customer?: Customer): CustomerFormValues {
  if (mode === "edit" && customer) {
    return {
      name: customer.name,
      code: customer.code ?? "",
      company: customer.company ?? "",
      email: customer.email ?? "",
      phone: customer.phone ?? "",
      taxId: customer.taxId ?? "",
      billingAddress: customer.billingAddress ?? "",
      billingCity: customer.billingCity ?? "",
      billingState: customer.billingState ?? "",
      billingCountry: customer.billingCountry ?? "",
      billingPostalCode: customer.billingPostalCode ?? "",
      shippingAddress: customer.shippingAddress ?? "",
      shippingCity: customer.shippingCity ?? "",
      shippingState: customer.shippingState ?? "",
      shippingCountry: customer.shippingCountry ?? "",
      shippingPostalCode: customer.shippingPostalCode ?? "",
      notes: customer.notes ?? "",
    };
  }
  return {
    name: "",
    code: "",
    company: "",
    email: "",
    phone: "",
    taxId: "",
    billingAddress: "",
    billingCity: "",
    billingState: "",
    billingCountry: "",
    billingPostalCode: "",
    shippingAddress: "",
    shippingCity: "",
    shippingState: "",
    shippingCountry: "",
    shippingPostalCode: "",
    notes: "",
  };
}

export function CustomerForm({ mode, customer }: CustomerFormProps) {
  const router = useRouter();
  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer(customer?.id ?? "");

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: toDefaultValues(mode, customer),
  });

  const onSubmit = handleSubmit(async (values) => {
    const payload = {
      name: values.name.trim(),
      code: values.code.trim() || null,
      company: values.company.trim() || null,
      email: values.email.trim() || null,
      phone: values.phone.trim() || null,
      taxId: values.taxId.trim() || null,
      billingAddress: values.billingAddress.trim() || null,
      billingCity: values.billingCity.trim() || null,
      billingState: values.billingState.trim() || null,
      billingCountry: values.billingCountry.trim() || null,
      billingPostalCode: values.billingPostalCode.trim() || null,
      shippingAddress: values.shippingAddress.trim() || null,
      shippingCity: values.shippingCity.trim() || null,
      shippingState: values.shippingState.trim() || null,
      shippingCountry: values.shippingCountry.trim() || null,
      shippingPostalCode: values.shippingPostalCode.trim() || null,
      notes: values.notes.trim() || null,
    };
    try {
      if (mode === "create") {
        await createCustomer.mutateAsync(payload);
        toast.success({
          title: "Customer Created",
          description: `"${payload.name}" has been created successfully.`,
        });
      } else {
        await updateCustomer.mutateAsync(payload);
        toast.success({ title: "Customer Updated", description: "Your changes have been saved." });
      }
      router.push("/dashboard/sales/customers");
    } catch (error) {
      toast.error({
        title: mode === "create" ? "Could Not Create Customer" : "Could Not Update Customer",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  });

  return (
    <div className="flex flex-col gap-5">
      {/* Basic Information */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Basic Information</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">Name, contact details, and identifiers.</p>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Controller
            control={control}
            name="name"
            render={({ field }) => (
              <Input
                label="Name"
                required
                placeholder="Full name"
                value={field.value}
                onChange={field.onChange}
                error={errors.name?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="code"
            render={({ field }) => (
              <Input
                label="Code"
                placeholder="e.g. CUST-001"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="company"
            render={({ field }) => (
              <Input
                label="Company"
                placeholder="Company name"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="taxId"
            render={({ field }) => (
              <Input
                label="Tax ID"
                placeholder="VAT / GST / Tax number"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="email"
            render={({ field }) => (
              <Input
                label="Email"
                type="email"
                placeholder="customer@example.com"
                value={field.value}
                onChange={field.onChange}
                error={errors.email?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="phone"
            render={({ field }) => (
              <Input
                label="Phone"
                placeholder="+1 555 000 0000"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </div>
      </Card>

      {/* Billing Address */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Billing Address</h2>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Controller
              control={control}
              name="billingAddress"
              render={({ field }) => (
                <Input
                  label="Address"
                  placeholder="Street address"
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </div>
          <Controller
            control={control}
            name="billingCity"
            render={({ field }) => (
              <Input
                label="City"
                placeholder="City"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="billingState"
            render={({ field }) => (
              <Input
                label="State / Province"
                placeholder="State"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="billingCountry"
            render={({ field }) => (
              <Input
                label="Country"
                placeholder="Country"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="billingPostalCode"
            render={({ field }) => (
              <Input
                label="Postal Code"
                placeholder="ZIP / Postal code"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </div>
      </Card>

      {/* Shipping Address */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Shipping Address</h2>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Controller
              control={control}
              name="shippingAddress"
              render={({ field }) => (
                <Input
                  label="Address"
                  placeholder="Street address"
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </div>
          <Controller
            control={control}
            name="shippingCity"
            render={({ field }) => (
              <Input
                label="City"
                placeholder="City"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="shippingState"
            render={({ field }) => (
              <Input
                label="State / Province"
                placeholder="State"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="shippingCountry"
            render={({ field }) => (
              <Input
                label="Country"
                placeholder="Country"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="shippingPostalCode"
            render={({ field }) => (
              <Input
                label="Postal Code"
                placeholder="ZIP / Postal code"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </div>
      </Card>

      {/* Notes */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Notes</h2>
        <div className="mt-5">
          <Controller
            control={control}
            name="notes"
            render={({ field }) => (
              <Textarea
                label="Notes"
                placeholder="Internal notes about this customer..."
                rows={3}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </div>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/sales/customers")}
        >
          Cancel
        </Button>
        <Button
          type="button"
          leftIcon={<Save className="h-4 w-4" />}
          isLoading={isSubmitting}
          onClick={onSubmit}
        >
          {mode === "create" ? "Create Customer" : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}
