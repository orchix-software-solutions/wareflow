import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as themeService from "./theme.service";
import { updateThemeSettingsSchema, type UpdateThemeSettingsInput } from "./theme.validator";

export async function getThemeSettingsController(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const result = await themeService.getThemeSettings();
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result));
}

export async function updateThemeSettingsController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: updateThemeSettingsSchema });
  const body = request.body as UpdateThemeSettingsInput;
  const result = await themeService.updateThemeSettings(body);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result, "Theme settings updated successfully"));
}
