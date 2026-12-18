import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as customersService from "./customers.service";
import {
  customerIdParamSchema,
  createCustomerSchema,
  updateCustomerSchema,
  listCustomersQuerySchema,
  type CustomerIdParam,
  type CreateCustomerInput,
  type UpdateCustomerInput,
  type ListCustomersQuery,
} from "./customers.validator";

export async function listCustomersController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listCustomersQuerySchema });
  const query = request.query as ListCustomersQuery;
  const { data, meta } = await customersService.listCustomersService(query);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.paginated(data, meta));
}

export async function getCustomerController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: customerIdParamSchema });
  const { id } = request.params as CustomerIdParam;
  const customer = await customersService.getCustomerService(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(customer));
}

export async function createCustomerController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createCustomerSchema });
  const body = request.body as CreateCustomerInput;
  const customer = await customersService.createCustomerService(body);
  reply
    .status(HTTP_STATUS.CREATED)
    .send(ApiResponse.created(customer, "Customer created successfully"));
}

export async function updateCustomerController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: customerIdParamSchema, body: updateCustomerSchema });
  const { id } = request.params as CustomerIdParam;
  const body = request.body as UpdateCustomerInput;
  const customer = await customersService.updateCustomerService(id, body);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(customer, "Customer updated successfully"));
}

export async function deleteCustomerController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: customerIdParamSchema });
  const { id } = request.params as CustomerIdParam;
  await customersService.deleteCustomerService(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Customer deleted successfully"));
}
