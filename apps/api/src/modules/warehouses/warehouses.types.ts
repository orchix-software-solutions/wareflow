export interface WarehouseResponse {
  id: string;
  code: string | null;
  name: string;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postalCode: string | null;
  status: "active" | "inactive";
  productsCount: number;
  totalStock: number;
  createdAt: string;
  updatedAt: string;
}
