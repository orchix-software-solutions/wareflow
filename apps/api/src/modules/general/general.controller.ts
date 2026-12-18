import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as generalService from "./general.service";
import { updateGeneralSettingsSchema, type UpdateGeneralSettingsInput } from "./general.validator";

export async function getGeneralSettingsController(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const result = await generalService.getGeneralSettings();
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result));
}

export async function updateGeneralSettingsController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: updateGeneralSettingsSchema });
  const body = request.body as UpdateGeneralSettingsInput;
  const result = await generalService.updateGeneralSettings(body);
  reply
    .status(HTTP_STATUS.OK)
    .send(ApiResponse.ok(result, "General settings updated successfully"));
}
