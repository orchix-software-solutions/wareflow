import type { FastifyReply, FastifyRequest } from "fastify";
import { AuthenticationError } from "@/core/api-error";
import { and, eq } from "drizzle-orm";
import { db, users } from "@wareflow/db";
import { verifyAccessToken } from "./jwt";
import { loadRolePermissions } from "./permissions";

const BEARER_PREFIX = "Bearer ";

/** Fastify preHandler that verifies the Authorization header and attaches the decoded user. */
export async function authenticate(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
  const authHeader = request.headers.authorization;

  if (!authHeader || !authHeader.startsWith(BEARER_PREFIX)) {
    throw new AuthenticationError("Authentication required");
  }

  const token = authHeader.slice(BEARER_PREFIX.length).trim();

  let payload: ReturnType<typeof verifyAccessToken>;
  try {
    payload = verifyAccessToken(token);
    if (!payload.orgId) throw new Error("token has no organization");
  } catch {
    throw new AuthenticationError("Invalid or expired token");
  }

  // A signed token outlives its user: re-check the user still exists, is active and
  // still belongs to the token's org (users has no RLS, so this runs pre-tenant).
  const [user] = await db
    .select({ id: users.id, roleId: users.role, passwordChangedAt: users.passwordChangedAt })
    .from(users)
    .where(
      and(
        eq(users.id, payload.sub),
        eq(users.organizationId, payload.orgId),
        eq(users.isActive, true),
      ),
    )
    .limit(1);
  if (!user) throw new AuthenticationError("Invalid or expired token");
  // A password change (self-service or admin reset) signs out every older session.
  if (
    user.passwordChangedAt &&
    (payload.iat ?? 0) < Math.floor(user.passwordChangedAt.getTime() / 1000)
  ) {
    throw new AuthenticationError("Your password was changed. Please sign in again");
  }

  request.user = payload;
  // Re-read every request, so a role change or permission edit applies immediately.
  request.permissions = await loadRolePermissions(payload.orgId, user.roleId);
}
