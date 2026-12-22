import type { Actor } from "@/platform/auth/actor";
import type { PlatformRole } from "@/platform/auth/roles";
import { ForbiddenError } from "@/platform/errors";

export interface Permission {
  /** Format: "<feature>.<verb>", for example "refunds.approve". */
  id: string;
  description: string;
  roles: readonly PlatformRole[];
  /** When true, agents (MCP clients) can never get this permission. Use it for every approve or reject decision. */
  humanOnly?: boolean;
}

export function definePermission(p: Permission): Permission {
  return p;
}

export function can(actor: Actor, permission: Permission): boolean {
  if (permission.humanOnly && actor.type !== "human") return false;
  return actor.roles.some((r) => permission.roles.includes(r));
}

/** Throw ForbiddenError when the actor does not have the permission. Call it in every action, query and MCP tool. */
export function requirePermission(actor: Actor, permission: Permission): void {
  if (!can(actor, permission)) {
    throw new ForbiddenError(`${actor.type} ${actor.id} does not have permission ${permission.id}`);
  }
}
