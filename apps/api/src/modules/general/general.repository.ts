import { db, generalSettings, type GeneralSettings } from "@wareflow/db";

const DEFAULT_GENERAL: Omit<GeneralSettings, "id" | "organizationId" | "createdAt" | "updatedAt"> =
  {
    applicationName: "WareFlow",
    defaultLanguage: "en",
    timezone: "UTC",
    dateFormat: "DD/MM/YYYY",
    timeFormat: "24",
    currency: "USD",
    currencySymbol: "$",
    currencyPosition: "before",
    decimalPlaces: "2",
    firstDayOfWeek: "sunday",
    metaTitleTemplate: "%PAGE_TITLE% | WareFlow",
    defaultMetaDescription:
      "WareFlow is an enterprise warehouse and inventory platform for managing products, purchases, sales, and reports.",
  };

export async function findGeneralSettings(): Promise<GeneralSettings | undefined> {
  return db.query.generalSettings.findFirst();
}

export async function upsertGeneralSettings(
  data: Partial<typeof DEFAULT_GENERAL>,
): Promise<GeneralSettings> {
  const existing = await findGeneralSettings();
  if (existing) {
    const [updated] = await db
      .update(generalSettings)
      .set({ ...data, updatedAt: new Date() })
      .returning();
    return updated!;
  }
  const [created] = await db
    .insert(generalSettings)
    .values({ ...DEFAULT_GENERAL, ...data })
    .returning();
  return created!;
}
