import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as emailService from "./email.service";
import {
  sendTestEmailSchema,
  updateEmailSettingsSchema,
  type SendTestEmailInput,
  type UpdateEmailSettingsInput,
} from "./email.validator";

export async function getEmailSettingsController(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const result = await emailService.getEmailSettings();
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result));
}

export async function updateEmailSettingsController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: updateEmailSettingsSchema });
  const body = request.body as UpdateEmailSettingsInput;
  const result = await emailService.updateEmailSettings(body);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result, "Email settings updated successfully"));
}

export async function sendTestEmailController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: sendTestEmailSchema });
  const body = request.body as SendTestEmailInput;
  const result = await emailService.sendTestEmail(body);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result));
}
