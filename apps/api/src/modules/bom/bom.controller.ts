import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as bomService from "./bom.service";
import {
  bomIdParamSchema,
  createBomSchema,
  updateBomSchema,
  listBomsQuerySchema,
  type BomIdParam,
  type ListBomsQuery,
  type CreateBomInput,
  type UpdateBomInput,
} from "./bom.validator";

export async function listBomsController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listBomsQuerySchema });
  const query = request.query as ListBomsQuery;
  const { data, meta } = await bomService.listBoms(query);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.paginated(data, meta));
}

export async function getBomController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: bomIdParamSchema });
  const { id } = request.params as BomIdParam;
  const bom = await bomService.getBom(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(bom));
}

export async function createBomController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createBomSchema });
  const input = request.body as CreateBomInput;
  const bom = await bomService.createBom(input);
  reply.status(HTTP_STATUS.CREATED).send(ApiResponse.created(bom));
}

export async function updateBomController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: bomIdParamSchema, body: updateBomSchema });
  const { id } = request.params as BomIdParam;
  const input = request.body as UpdateBomInput;
  const bom = await bomService.updateBom(id, input);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(bom));
}

export async function deleteBomController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: bomIdParamSchema });
  const { id } = request.params as BomIdParam;
  await bomService.deleteBom(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null));
}
