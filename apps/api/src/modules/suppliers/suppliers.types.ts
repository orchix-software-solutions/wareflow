export interface SupplierDocumentResponse {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  url: string;
  createdAt: string;
}

export interface SupplierResponse {
  id: string;
  code: string | null;
  name: string;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  taxId: string | null;
  paymentTerms: string;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postalCode: string | null;
  notes: string | null;
  status: "active" | "inactive";
  documents: SupplierDocumentResponse[];
  createdAt: string;
  updatedAt: string;
}
