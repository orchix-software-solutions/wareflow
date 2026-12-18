"use client";

import { Can } from "@/components/common/can";
import { useCan } from "@/hooks/use-can";
import { useState, useEffect } from "react";
import { FileText, Receipt, ShoppingCart, ClipboardList, Info } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useMounted } from "@/hooks/use-mounted";
import { useAuthStore } from "@/store/use-auth-store";
import { useCompanySettings, useUpdateCompanySettings } from "@/hooks/company";
import { toast } from "@/lib/toast";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { FileUpload } from "@/components/ui/file-upload";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Button } from "@/components/ui/button";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import type { PhoneValue } from "@/components/ui/phone-input/phone-input.types";

const COUNTRY_OPTIONS = [
  { label: "Australia", value: "AU" },
  { label: "Canada", value: "CA" },
  { label: "China", value: "CN" },
  { label: "France", value: "FR" },
  { label: "Germany", value: "DE" },
  { label: "India", value: "IN" },
  { label: "Indonesia", value: "ID" },
  { label: "Italy", value: "IT" },
  { label: "Japan", value: "JP" },
  { label: "Malaysia", value: "MY" },
  { label: "Mexico", value: "MX" },
  { label: "Netherlands", value: "NL" },
  { label: "New Zealand", value: "NZ" },
  { label: "Philippines", value: "PH" },
  { label: "Saudi Arabia", value: "SA" },
  { label: "Singapore", value: "SG" },
  { label: "South Africa", value: "ZA" },
  { label: "South Korea", value: "KR" },
  { label: "Spain", value: "ES" },
  { label: "Sweden", value: "SE" },
  { label: "Switzerland", value: "CH" },
  { label: "Thailand", value: "TH" },
  { label: "United Arab Emirates", value: "AE" },
  { label: "United Kingdom", value: "GB" },
  { label: "United States", value: "US" },
  { label: "Vietnam", value: "VN" },
];

const LOGO_ACCEPT = "image/png,image/jpeg,image/svg+xml,.png,.jpg,.jpeg,.svg";

const DOCUMENT_USAGES = [
  { icon: FileText, label: "Quotations & estimates" },
  { icon: ShoppingCart, label: "Purchase orders" },
  { icon: Receipt, label: "Invoices & receipts" },
  { icon: ClipboardList, label: "Delivery notes & packing slips" },
];

const COUNTRY_PHONE_CODES = ["+971", "+65", "+61", "+60", "+44", "+91", "+1"];

function parsePhone(raw: string): PhoneValue {
  for (const code of COUNTRY_PHONE_CODES) {
    if (raw.startsWith(code)) {
      return { countryCode: code, number: raw.slice(code.length) };
    }
  }
  return { countryCode: "+91", number: raw };
}

interface FormValues {
  companyName: string;
  email: string;
  phone: PhoneValue;
  website: string;
  taxId: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
}

const DEFAULT_VALUES: FormValues = {
  companyName: "",
  email: "",
  phone: { countryCode: "+91", number: "" },
  website: "",
  taxId: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  country: "",
  postalCode: "",
};

export default function CompanySettingsPage() {
  const { can } = useCan();
  const orgName = useAuthStore((s) => s.user?.organization?.name);
  usePageHeader(
    "Company Settings",
    orgName
      ? `Details for ${orgName}`
      : "Manage your company profile, address, and contact details.",
  );
  useSeo(
    "Company Settings",
    "Manage your company profile, logo, address, and contact details used on invoices, purchase orders, and other documents.",
  );

  const { data: settings, isLoading } = useCompanySettings();
  const { mutate, isPending } = useUpdateCompanySettings();
  const mounted = useMounted();

  const [values, setValues] = useState<FormValues>(DEFAULT_VALUES);
  const [pendingLogo, setPendingLogo] = useState<File | null | undefined>(undefined);

  useEffect(() => {
    if (!settings) return;
    setValues({
      companyName: settings.companyName,
      email: settings.email,
      phone: parsePhone(settings.phone),
      website: settings.website,
      taxId: settings.taxId,
      addressLine1: settings.addressLine1,
      addressLine2: settings.addressLine2,
      city: settings.city,
      state: settings.state,
      country: settings.country,
      postalCode: settings.postalCode,
    });
    setPendingLogo(undefined);
  }, [settings]);

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function handleCancel() {
    if (settings) {
      setValues({
        companyName: settings.companyName,
        email: settings.email,
        phone: parsePhone(settings.phone),
        website: settings.website,
        taxId: settings.taxId,
        addressLine1: settings.addressLine1,
        addressLine2: settings.addressLine2,
        city: settings.city,
        state: settings.state,
        country: settings.country,
        postalCode: settings.postalCode,
      });
    } else {
      setValues(DEFAULT_VALUES);
    }
    setPendingLogo(undefined);
  }

  function handleSave() {
    mutate(
      {
        companyName: values.companyName,
        email: values.email,
        phone: values.phone.countryCode + values.phone.number,
        website: values.website,
        taxId: values.taxId,
        addressLine1: values.addressLine1,
        addressLine2: values.addressLine2,
        city: values.city,
        state: values.state,
        country: values.country,
        postalCode: values.postalCode,
        ...(pendingLogo instanceof File ? { companyLogo: pendingLogo } : {}),
      },
      {
        onSuccess: () => {
          toast.success({ title: "Saved", description: "Company settings updated successfully." });
          setPendingLogo(undefined);
        },
        onError: (err) => {
          toast.error({ title: "Save failed", description: err.message ?? "Something went wrong" });
        },
      },
    );
  }

  const logoValue = !mounted
    ? null
    : pendingLogo === undefined
      ? (settings?.logoUrl ?? null)
      : pendingLogo;

  if (isLoading && !settings) return <FullPageSpinner />;

  return (
    <fieldset
      disabled={!can("settings.edit")}
      className="min-w-0 border-0 p-0 mx-auto flex w-full max-w-2xl flex-col gap-5"
    >
      {/* Company Logo */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Company Logo</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Appears on documents and communications sent to your customers and vendors.
        </p>

        {/* Square image callout */}
        <div className="mt-5 flex items-start gap-2.5 rounded-[10px] border border-brand-100 bg-brand-50 px-4 py-3">
          <Info className="mt-px h-4 w-4 shrink-0 text-brand-600" />
          <p className="text-[13px] leading-relaxed text-brand-700">
            Upload a <strong>square image</strong> (1:1 ratio) for the best results — a non-square
            logo may appear cropped or stretched on printed documents.
          </p>
        </div>

        {/* Upload zone — max-width keeps it from becoming a wide banner */}
        <div data-tour="logo-upload" className="mt-4 max-w-sm">
          <FileUpload
            label="Logo"
            value={logoValue}
            onChange={setPendingLogo}
            accept={LOGO_ACCEPT}
            maxSizeMB={2}
            hint="PNG, JPG, or SVG · Max 2 MB · Recommended 512 × 512 px"
          />
        </div>

        {/* Appears on */}
        <div className="mt-5">
          <p className="mb-2.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-400">
            Appears on
          </p>
          <div className="flex flex-wrap gap-2">
            {DOCUMENT_USAGES.map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5"
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="text-[12px] font-medium text-slate-600">{label}</span>
              </span>
            ))}
          </div>
        </div>
      </Card>

      {/* Company Information */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Company Information</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Basic identity and contact details for your company.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input
              label="Company Name"
              value={values.companyName}
              onChange={(e) => set("companyName", e.target.value)}
              placeholder="Acme Corporation"
              required
            />
          </div>

          <Input
            label="Email"
            type="email"
            value={values.email}
            onChange={(e) => set("email", e.target.value)}
            placeholder="hello@company.com"
            required
          />

          <PhoneInput
            label="Phone"
            value={values.phone}
            onChange={(v) => set("phone", v)}
            required
          />

          <Input
            label="Website"
            type="url"
            value={values.website}
            onChange={(e) => set("website", e.target.value)}
            placeholder="https://company.com"
          />

          <Input
            label="Tax ID / GST Number"
            value={values.taxId}
            onChange={(e) => set("taxId", e.target.value)}
            placeholder="e.g. GST29ABCDE1234F1Z5"
          />
        </div>
      </Card>

      {/* Address */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Address</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Physical location or registered address of your company.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input
              label="Address Line 1"
              value={values.addressLine1}
              onChange={(e) => set("addressLine1", e.target.value)}
              placeholder="Street address, P.O. box"
            />
          </div>

          <div className="sm:col-span-2">
            <Input
              label="Address Line 2"
              value={values.addressLine2}
              onChange={(e) => set("addressLine2", e.target.value)}
              placeholder="Apartment, suite, unit (optional)"
            />
          </div>

          <Input
            label="City"
            value={values.city}
            onChange={(e) => set("city", e.target.value)}
            placeholder="City"
          />

          <Input
            label="State / Province"
            value={values.state}
            onChange={(e) => set("state", e.target.value)}
            placeholder="State or province"
          />

          <div className="sm:col-span-2">
            <SearchableSelect
              label="Country"
              options={COUNTRY_OPTIONS}
              value={values.country}
              onValueChange={(v) => set("country", v)}
              placeholder="Select country"
              searchPlaceholder="Search countries..."
            />
          </div>

          <Input
            label="Postal / ZIP Code"
            value={values.postalCode}
            onChange={(e) => set("postalCode", e.target.value)}
            placeholder="Postal or ZIP code"
          />
        </div>
      </Card>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3">
        <Can permission="settings.edit">
          <Button variant="outline" type="button" onClick={handleCancel} disabled={isPending}>
            Cancel
          </Button>
        </Can>
        <Can permission="settings.edit">
          <Button type="button" onClick={handleSave} isLoading={isPending} disabled={isPending}>
            Save Changes
          </Button>
        </Can>
      </div>
    </fieldset>
  );
}
