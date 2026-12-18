import type { FastifyReply, FastifyRequest } from "fastify";
import { PERMISSION_AREAS } from "@wareflow/shared";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import { getActor } from "@/modules/users/users.service";
import * as service from "./roles.service";
import {
  createRoleSchema,
  roleIdParamSchema,
  updateRoleSchema,
  type CreateRoleInput,
  type RoleIdParam,
  type UpdateRoleInput,
} from "./roles.validator";

export async function listRolesController(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(await service.listRolesService()));
}

export async function getRoleController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: roleIdParamSchema });
  const { id } = request.params as RoleIdParam;
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(await service.getRoleService(id)));
}

export async function createRoleController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createRoleSchema });
  const role = await service.createRoleService(
    await getActor(request),
    request.body as CreateRoleInput,
  );
  reply.status(HTTP_STATUS.CREATED).send(ApiResponse.created(role, "Role created successfully"));
}

export async function updateRoleController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: roleIdParamSchema, body: updateRoleSchema });
  const { id } = request.params as RoleIdParam;
  const role = await service.updateRoleService(
    await getActor(request),
    id,
    request.body as UpdateRoleInput,
  );
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(role, "Role updated successfully"));
}

export async function deleteRoleController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: roleIdParamSchema });
  const { id } = request.params as RoleIdParam;
  await service.deleteRoleService(await getActor(request), id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Role deleted successfully"));
}

export async function listPermissionsController(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(PERMISSION_AREAS));
}
