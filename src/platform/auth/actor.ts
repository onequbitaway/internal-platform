import type { PlatformRole } from "./roles";

/** The person or agent that does an operation. The audit log records the actor type. */
export interface Actor {
  type: "human" | "agent" | "system";
  id: string;
  name: string;
  roles: PlatformRole[];
}

export const SYSTEM_ACTOR: Actor = { type: "system", id: "system", name: "System", roles: [] };
