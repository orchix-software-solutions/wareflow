import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  listCustomersController,
  getCustomerController,
  createCustomerController,
  updateCustomerController,
  deleteCustomerController,
} from "./customers.controller";

const BASE = "/api/sales/customers";

export async function customersRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    BASE,
    {
      preHandler: [authenticate, requirePermission("customers.view")],
      schema: { tags: ["Customers"], summary: "List customers (paginated)" },
    },
    asyncHandler(listCustomersController),
  );

  fastify.get(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("customers.view")],
      schema: { tags: ["Customers"], summary: "Get a single customer" },
    },
    asyncHandler(getCustomerController),
  );

  fastify.post(
    BASE,
    {
      preHandler: [authenticate, requirePermission("customers.create")],
      schema: { tags: ["Customers"], summary: "Create a customer" },
    },
    asyncHandler(createCustomerController),
  );

  fastify.patch(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("customers.edit")],
      schema: { tags: ["Customers"], summary: "Update a customer" },
    },
    asyncHandler(updateCustomerController),
  );

  fastify.delete(
    `${BASE}/:id`,
    {
      preHandler: [authenticate, requirePermission("customers.delete")],
      schema: { tags: ["Customers"], summary: "Delete a customer" },
    },
    asyncHandler(deleteCustomerController),
  );
}
