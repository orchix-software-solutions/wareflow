import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as service from "./specification-templates.service";
import {
  specificationTemplateIdParamSchema,
  createSpecificationTemplateSchema,
  importSpecificationFieldsSchema,
  listSpecificationTemplatesQuerySchema,
  updateSpecificationTemplateSchema,
  type SpecificationTemplateIdParam,
  type CreateSpecificationTemplateInput,
  type ImportSpecificationFieldsInput,
  type ListSpecificationTemplatesQuery,
  type UpdateSpecificationTemplateInput,
} from "./specification-templates.validator";

export async function listSpecificationTemplatesController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listSpecificationTemplatesQuerySchema });
  const query = request.query as ListSpecificationTemplatesQuery;

  const { data, meta } = await service.listTemplates(query);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.paginated(data, meta));
}

export async function getSpecificationTemplateController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: specificationTemplateIdParamSchema });
  const { id } = request.params as SpecificationTemplateIdParam;

  const template = await service.getTemplate(id);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(template));
}

export async function createSpecificationTemplateController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createSpecificationTemplateSchema });
  const body = request.body as CreateSpecificationTemplateInput;

  const template = await service.createTemplate(body);

  reply
    .status(HTTP_STATUS.CREATED)
    .send(ApiResponse.created(template, "Specification template created successfully"));
}

export async function updateSpecificationTemplateController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, {
    params: specificationTemplateIdParamSchema,
    body: updateSpecificationTemplateSchema,
  });
  const { id } = request.params as SpecificationTemplateIdParam;
  const body = request.body as UpdateSpecificationTemplateInput;

  const template = await service.updateTemplate(id, body);

  reply
    .status(HTTP_STATUS.OK)
    .send(ApiResponse.ok(template, "Specification template updated successfully"));
}

export async function importSpecificationFieldsController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, {
    params: specificationTemplateIdParamSchema,
    body: importSpecificationFieldsSchema,
  });
  const { id } = request.params as SpecificationTemplateIdParam;
  const body = request.body as ImportSpecificationFieldsInput;

  const result = await service.importFields(id, body);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result, "Specification fields imported"));
}

export async function deleteSpecificationTemplateController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: specificationTemplateIdParamSchema });
  const { id } = request.params as SpecificationTemplateIdParam;

  await service.deleteTemplate(id);

  reply
    .status(HTTP_STATUS.OK)
    .send(ApiResponse.ok(null, "Specification template deleted successfully"));
}
