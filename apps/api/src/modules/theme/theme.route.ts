import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import { getThemeSettingsController, updateThemeSettingsController } from "./theme.controller";

export async function themeRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    "/api/settings/theme",
    {
      schema: {
        tags: ["Settings"],
        summary: "Get current theme settings",
      },
    },
    asyncHandler(getThemeSettingsController),
  );

  fastify.put(
    "/api/settings/theme",
    {
      preHandler: [authenticate, requirePermission("settings.edit")],
      schema: {
        tags: ["Settings"],
        summary:
          "Update theme settings (themeMode, colorTheme, fontFamily, fontSize, sidebarDefault)",
      },
    },
    asyncHandler(updateThemeSettingsController),
  );
}
