import type { FastifyRequest, FastifyReply } from "fastify";
import { db, organizations, withOrg } from "@wareflow/db";
import { ApiError, InternalError } from "./api-error";
import { verifyAccessToken } from "@/infra/jwt";

type AsyncRouteHandler = (
  request: FastifyRequest,
  reply: FastifyReply,
) => Promise<void | FastifyReply>;

const NO_TENANT = "00000000-0000-0000-0000-000000000000";

/**
 * Tenant for a request: the authenticated user's org. Public GETs (theme, branding, company and
 * general settings read before login) use the bearer token's org if one is sent, else the only
 * organization when exactly one exists, else the nil tenant (RLS returns nothing -> defaults).
 * Other unauthenticated routes (login, register, OTP) run with no tenant.
 */
async function resolveOrgId(request: FastifyRequest): Promise<string | undefined> {
  if (request.user?.orgId) return request.user.orgId;
  if (request.method !== "GET") return undefined;

  const bearer = request.headers.authorization?.startsWith("Bearer ")
    ? request.headers.authorization.slice(7).trim()
    : undefined;
  if (bearer) {
    try {
      const orgId = verifyAccessToken(bearer).orgId;
      if (orgId) return orgId;
    } catch {
      // fall through to the single-org default
    }
  }

  const orgs = await db.select({ id: organizations.id }).from(organizations).limit(2);
  // The nil uuid matches no rows (an unset app.org_id can error on a reused connection).
  return orgs.length === 1 ? orgs[0]!.id : NO_TENANT;
}

/** Wraps an async route handler to forward errors to the Fastify error handler. */
export function asyncHandler(handler: AsyncRouteHandler): AsyncRouteHandler {
  const wrapped = async (
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void | FastifyReply> => {
    try {
      const orgId = await resolveOrgId(request);
      if (!orgId) return await handler(request, reply);

      // Hold any reply.send() until the tenant transaction has committed: otherwise the client
      // can see "success" for a write that then rolls back, or read before the write is visible.
      const send = reply.send.bind(reply);
      let held: { payload: unknown } | undefined;
      reply.send = ((payload?: unknown) => {
        held = { payload };
        return reply;
      }) as typeof reply.send;
      let result: void | FastifyReply;
      try {
        result = await withOrg(orgId, () => handler(request, reply));
      } finally {
        reply.send = send;
      }
      return held ? send(held.payload) : result;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new InternalError(
        error instanceof Error ? error.message : "An unexpected error occurred",
      );
    }
  };

  Object.defineProperty(wrapped, "name", { value: handler.name });
  return wrapped;
}
