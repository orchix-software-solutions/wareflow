import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { CompanySettings, UpdateCompanySettingsPayload } from "@/types/company-settings";
import { COMPANY_SETTINGS_QUERY_KEY } from "./use-company-settings";

function toFormData(payload: UpdateCompanySettingsPayload): FormData {
  const fd = new FormData();
  fd.append("companyName", payload.companyName);
  fd.append("email", payload.email);
  fd.append("phone", payload.phone);
  fd.append("website", payload.website ?? "");
  fd.append("taxId", payload.taxId ?? "");
  fd.append("addressLine1", payload.addressLine1);
  fd.append("addressLine2", payload.addressLine2 ?? "");
  fd.append("city", payload.city);
  fd.append("state", payload.state);
  fd.append("country", payload.country);
  fd.append("postalCode", payload.postalCode);
  if (payload.companyLogo instanceof File) {
    fd.append("companyLogo", payload.companyLogo);
  }
  return fd;
}

export function useUpdateCompanySettings() {
  const queryClient = useQueryClient();

  return useMutation<CompanySettings, ApiError, UpdateCompanySettingsPayload>({
    mutationFn: (payload) =>
      apiClient.putForm<CompanySettings>("/settings/company", toFormData(payload)),
    onSuccess: (data) => {
      queryClient.setQueryData(COMPANY_SETTINGS_QUERY_KEY, data);
      queryClient.invalidateQueries({ queryKey: ["branding"] }); // sidebar logo falls back to the company logo
    },
  });
}
