import { z } from "zod";

export const updateThemeSettingsSchema = z.object({
  themeMode: z.enum(["light", "dark", "system"]),
  colorTheme: z.enum([
    "ocean-blue",
    "emerald-green",
    "royal-purple",
    "sunset-orange",
    "crimson-red",
  ]),
  fontFamily: z.enum(["inter", "poppins", "roboto", "ibm-plex"]),
  fontSize: z.enum(["small", "medium", "large"]),
  sidebarDefault: z.enum(["expanded", "collapsed"]),
});

export type UpdateThemeSettingsInput = z.infer<typeof updateThemeSettingsSchema>;
