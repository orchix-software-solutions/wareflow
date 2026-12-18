import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS } from "@/core";
import * as whatsappService from "./whatsapp.service";

export async function getWhatsAppSessionController(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const result = await whatsappService.getWhatsAppSession();
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result));
}

export async function connectWhatsAppController(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const result = await whatsappService.connectWhatsApp();
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result));
}

export async function disconnectWhatsAppController(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const result = await whatsappService.disconnectWhatsApp();
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result));
}

export async function getWhatsAppQrController(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const result = await whatsappService.getWhatsAppQr();
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result));
}

export async function getWhatsAppStatusController(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const result = await whatsappService.pollWhatsAppStatus();
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result));
}

export async function regenerateWhatsAppQrController(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const result = await whatsappService.regenerateWhatsAppQr();
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result));
}
