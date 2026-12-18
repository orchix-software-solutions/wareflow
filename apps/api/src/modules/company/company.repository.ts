import { db, companySettings, type CompanySettings } from "@wareflow/db";

const DEFAULT_COMPANY: Omit<CompanySettings, "id" | "organizationId" | "createdAt" | "updatedAt"> =
  {
    companyName: "",
    email: "",
    phone: "",
    website: "",
    taxId: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    country: "",
    postalCode: "",
  };

export async function findCompanySettings(): Promise<CompanySettings | undefined> {
  return db.query.companySettings.findFirst();
}

export async function upsertCompanySettings(
  data: Partial<typeof DEFAULT_COMPANY>,
): Promise<CompanySettings> {
  const existing = await findCompanySettings();
  if (existing) {
    const [updated] = await db
      .update(companySettings)
      .set({ ...data, updatedAt: new Date() })
      .returning();
    return updated!;
  }
  const [created] = await db
    .insert(companySettings)
    .values({ ...DEFAULT_COMPANY, ...data })
    .returning();
  return created!;
}
