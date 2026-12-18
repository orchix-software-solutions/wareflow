export interface GeneralSettingsResponse {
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
