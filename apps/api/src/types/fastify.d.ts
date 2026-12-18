import "fastify";
import type { JwtPayload } from "@/infra/jwt";

declare module "fastify" {
  interface FastifyRequest {
    correlationId: string;
    requestStartTime: number;
    user?: JwtPayload;
    /** Permissions of the authenticated user's role, loaded by `authenticate`. */
    permissions?: Set<string>;
  }
}
