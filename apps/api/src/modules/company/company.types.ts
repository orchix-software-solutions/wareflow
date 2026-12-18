export interface CompanySettingsResponse {
  companyName: string;
  email: string;
  phone: string;
  website: string;
  taxId: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  logoUrl: string | null;
  logoUpdatedAt: string | null;
}
