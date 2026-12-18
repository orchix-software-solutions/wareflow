import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as service from "./users.service";
import {
  createUserSchema,
  listUsersQuerySchema,
  resetPasswordSchema,
  updateUserSchema,
  userIdParamSchema,
  type CreateUserInput,
  type ListUsersQuery,
  type ResetPasswordInput,
  type UpdateUserInput,
  type UserIdParam,
} from "./users.validator";

export async function listUsersController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listUsersQuerySchema });
  const { data, meta } = await service.listUsersService(request.query as ListUsersQuery);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.paginated(data, meta));
}

export async function getUserController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: userIdParamSchema });
  const { id } = request.params as UserIdParam;
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(await service.getUserService(id)));
}

export async function createUserController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createUserSchema });
  const user = await service.createUserService(
    await service.getActor(request),
    request.body as CreateUserInput,
  );
  reply.status(HTTP_STATUS.CREATED).send(ApiResponse.created(user, "User created successfully"));
}

export async function updateUserController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: userIdParamSchema, body: updateUserSchema });
  const { id } = request.params as UserIdParam;
  const user = await service.updateUserService(
    await service.getActor(request),
    id,
    request.body as UpdateUserInput,
  );
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(user, "User updated successfully"));
}

export async function resetPasswordController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: userIdParamSchema, body: resetPasswordSchema });
  const { id } = request.params as UserIdParam;
  await service.resetPasswordService(
    await service.getActor(request),
    id,
    request.body as ResetPasswordInput,
  );
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Password reset successfully"));
}
