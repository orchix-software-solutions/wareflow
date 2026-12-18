import { z } from "zod";

export const updateGeneralSettingsSchema = z.object({
  applicationName: z.string().min(1, "Application name is required"),
  defaultLanguage: z.string().default("en"),
  timezone: z.string().min(1, "Timezone is required"),
  dateFormat: z.string().min(1, "Date format is required"),
  timeFormat: z.enum(["12", "24"]),
  currency: z.string().min(1, "Currency is required"),
  currencySymbol: z.string().min(1, "Currency symbol is required"),
  currencyPosition: z.enum(["before", "after"]),
  decimalPlaces: z.enum(["0", "1", "2", "3", "4"]),
  firstDayOfWeek: z.enum(["sunday", "monday", "saturday"]),
  metaTitleTemplate: z.string().min(1, "Meta title template is required"),
  defaultMetaDescription: z.string().max(320, "Meta description is too long"),
});

export type UpdateGeneralSettingsInput = z.infer<typeof updateGeneralSettingsSchema>;
