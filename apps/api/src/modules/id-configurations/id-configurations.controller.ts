import type { FastifyRequest, FastifyReply } from "fastify";
import { ApiResponse, validateRequest } from "@/core";
import { updateIdConfigurationSchema } from "./id-configurations.validator";
import * as service from "./id-configurations.service";

export async function listIdConfigurationsController(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const data = await service.getAllConfigurations();
  reply.status(200).send(ApiResponse.ok(data));
}

export async function getIdConfigurationController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const { module } = request.params as { module: string };
  const data = await service.getConfiguration(module);
  reply.status(200).send(ApiResponse.ok(data));
}

export async function updateIdConfigurationController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const { module } = request.params as { module: string };
  validateRequest(request, { body: updateIdConfigurationSchema });
  const input = request.body as import("./id-configurations.validator").UpdateIdConfigurationInput;
  const data = await service.updateConfiguration(module, input);
  reply.status(200).send(ApiResponse.ok(data));
}
