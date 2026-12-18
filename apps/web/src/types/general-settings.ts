export interface GeneralSettings {
  applicationName: string;
  defaultLanguage: string;
  timezone: string;
  dateFormat: string;
  timeFormat: string;
  currency: string;
  currencySymbol: string;
  currencyPosition: string;
  decimalPlaces: string;
  firstDayOfWeek: string;
  metaTitleTemplate: string;
  defaultMetaDescription: string;
  applicationVersion: string;
  buildVersion: string;
  environment: string;
  storageProvider: string;
  databaseStatus: "connected" | "disconnected";
  lastUpdated: string | null;
}

export interface UpdateGeneralSettingsPayload {
  applicationName: string;
  defaultLanguage?: string;
  timezone: string;
  dateFormat: string;
  timeFormat: string;
  currency: string;
  currencySymbol: string;
  currencyPosition: string;
  decimalPlaces: string;
  firstDayOfWeek: string;
  metaTitleTemplate: string;
  defaultMetaDescription: string;
}
