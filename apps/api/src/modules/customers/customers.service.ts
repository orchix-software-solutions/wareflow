import { NotFoundError } from "@/core";
import { buildPaginationMeta, type PaginationMeta } from "@/types/common";
import type { Customer } from "@wareflow/db";
import type { CustomerResponse } from "./customers.types";
import type {
  CreateCustomerInput,
  ListCustomersQuery,
  UpdateCustomerInput,
} from "./customers.validator";
import * as repo from "./customers.repository";

function toResponse(customer: Customer): CustomerResponse {
  return {
    id: customer.id,
    name: customer.name,
    code: customer.code ?? null,
    company: customer.company ?? null,
    email: customer.email ?? null,
    phone: customer.phone ?? null,
    billingAddress: customer.billingAddress ?? null,
    billingCity: customer.billingCity ?? null,
    billingState: customer.billingState ?? null,
    billingCountry: customer.billingCountry ?? null,
    billingPostalCode: customer.billingPostalCode ?? null,
    shippingAddress: customer.shippingAddress ?? null,
    shippingCity: customer.shippingCity ?? null,
    shippingState: customer.shippingState ?? null,
    shippingCountry: customer.shippingCountry ?? null,
    shippingPostalCode: customer.shippingPostalCode ?? null,
    taxId: customer.taxId ?? null,
    notes: customer.notes ?? null,
    isActive: customer.isActive,
    createdAt: customer.createdAt.toISOString(),
    updatedAt: customer.updatedAt.toISOString(),
  };
}

export async function listCustomersService(
  query: ListCustomersQuery,
): Promise<{ data: CustomerResponse[]; meta: PaginationMeta }> {
  const { rows, total } = await repo.listCustomers({
    page: query.page,
    limit: query.limit,
    search: query.search,
    status: query.status,
    sort: query.sort,
    order: query.order,
  });

  return {
    data: rows.map(toResponse),
    meta: buildPaginationMeta(total, query.page, query.limit),
  };
}

export async function getCustomerService(id: string): Promise<CustomerResponse> {
  const customer = await repo.findCustomerById(id);
  if (!customer) throw new NotFoundError("Customer", id);
  return toResponse(customer);
}

export async function createCustomerService(input: CreateCustomerInput): Promise<CustomerResponse> {
  const created = await repo.insertCustomer({
    name: input.name,
    code: input.code ?? null,
    company: input.company ?? null,
    email: input.email ?? null,
    phone: input.phone ?? null,
    billingAddress: input.billingAddress ?? null,
    billingCity: input.billingCity ?? null,
    billingState: input.billingState ?? null,
    billingCountry: input.billingCountry ?? null,
    billingPostalCode: input.billingPostalCode ?? null,
    shippingAddress: input.shippingAddress ?? null,
    shippingCity: input.shippingCity ?? null,
    shippingState: input.shippingState ?? null,
    shippingCountry: input.shippingCountry ?? null,
    shippingPostalCode: input.shippingPostalCode ?? null,
    taxId: input.taxId ?? null,
    notes: input.notes ?? null,
    isActive: input.isActive ?? true,
  });
  return toResponse(created);
}

export async function updateCustomerService(
  id: string,
  input: UpdateCustomerInput,
): Promise<CustomerResponse> {
  const existing = await repo.findCustomerById(id);
  if (!existing) throw new NotFoundError("Customer", id);

  const changes: Parameters<typeof repo.updateCustomerRecord>[1] = {};
  if (input.name !== undefined) changes.name = input.name;
  if (input.code !== undefined) changes.code = input.code ?? null;
  if (input.company !== undefined) changes.company = input.company ?? null;
  if (input.email !== undefined) changes.email = input.email ?? null;
  if (input.phone !== undefined) changes.phone = input.phone ?? null;
  if (input.billingAddress !== undefined) changes.billingAddress = input.billingAddress ?? null;
  if (input.billingCity !== undefined) changes.billingCity = input.billingCity ?? null;
  if (input.billingState !== undefined) changes.billingState = input.billingState ?? null;
  if (input.billingCountry !== undefined) changes.billingCountry = input.billingCountry ?? null;
  if (input.billingPostalCode !== undefined)
    changes.billingPostalCode = input.billingPostalCode ?? null;
  if (input.shippingAddress !== undefined) changes.shippingAddress = input.shippingAddress ?? null;
  if (input.shippingCity !== undefined) changes.shippingCity = input.shippingCity ?? null;
  if (input.shippingState !== undefined) changes.shippingState = input.shippingState ?? null;
  if (input.shippingCountry !== undefined) changes.shippingCountry = input.shippingCountry ?? null;
  if (input.shippingPostalCode !== undefined)
    changes.shippingPostalCode = input.shippingPostalCode ?? null;
  if (input.taxId !== undefined) changes.taxId = input.taxId ?? null;
  if (input.notes !== undefined) changes.notes = input.notes ?? null;
  if (input.isActive !== undefined) changes.isActive = input.isActive;

  const updated = await repo.updateCustomerRecord(id, changes);
  return toResponse(updated ?? existing);
}

export async function deleteCustomerService(id: string): Promise<void> {
  const existing = await repo.findCustomerById(id);
  if (!existing) throw new NotFoundError("Customer", id);
  await repo.deleteCustomerRecord(id);
}
