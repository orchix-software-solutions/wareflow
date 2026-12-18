import { checkDatabaseConnection } from "@wareflow/db";
import { env } from "@/config/env";
import { findGeneralSettings, upsertGeneralSettings } from "./general.repository";
import type { UpdateGeneralSettingsInput } from "./general.validator";
import type { GeneralSettingsResponse } from "./general.types";
import type { GeneralSettings } from "@wareflow/db";

const APP_VERSION = "1.0.0";

function toResponse(
  row: GeneralSettings | undefined,
  databaseStatus: "connected" | "disconnected",
): GeneralSettingsResponse {
  return {
    applicationName: row?.applicationName ?? "WareFlow",
    defaultLanguage: row?.defaultLanguage ?? "en",
    timezone: row?.timezone ?? "UTC",
    dateFormat: row?.dateFormat ?? "DD/MM/YYYY",
    timeFormat: row?.timeFormat ?? "24",
    currency: row?.currency ?? "USD",
    currencySymbol: row?.currencySymbol ?? "$",
    currencyPosition: row?.currencyPosition ?? "before",
    decimalPlaces: row?.decimalPlaces ?? "2",
    firstDayOfWeek: row?.firstDayOfWeek ?? "sunday",
    metaTitleTemplate: row?.metaTitleTemplate ?? "%PAGE_TITLE% | WareFlow",
    defaultMetaDescription:
      row?.defaultMetaDescription ??
      "WareFlow is an enterprise warehouse and inventory platform for managing products, purchases, sales, and reports.",
    applicationVersion: APP_VERSION,
    buildVersion: `build-${APP_VERSION}-${env.NODE_ENV}`,
    environment: env.NODE_ENV,
    storageProvider: "MinIO",
    databaseStatus,
    lastUpdated: row?.updatedAt?.toISOString() ?? null,
  };
}

export async function getGeneralSettings(): Promise<GeneralSettingsResponse> {
  const [row, isConnected] = await Promise.all([findGeneralSettings(), checkDatabaseConnection()]);
  return toResponse(row, isConnected ? "connected" : "disconnected");
}

export async function updateGeneralSettings(
  input: UpdateGeneralSettingsInput,
): Promise<GeneralSettingsResponse> {
  const [row, isConnected] = await Promise.all([
    upsertGeneralSettings(input),
    checkDatabaseConnection(),
  ]);
  return toResponse(row, isConnected ? "connected" : "disconnected");
}
