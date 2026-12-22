import type { z } from "zod";
import type { Actor } from "@/platform/auth/actor";
import { type Permission, requirePermission } from "@/platform/rbac";

export interface McpToolContext {
  /** Always type "agent" for MCP calls. */
  actor: Actor;
}

export interface McpTool<S extends z.ZodObject = z.ZodObject> {
  /** Format: "<feature>.<verb_noun>", for example "refunds.list_pending". */
  name: string;
  title: string;
  description: string;
  input: S;
  permission: Permission;
  readOnly: boolean;
  /** Write tools must use withAudit, the same as the UI actions. */
  handler(input: z.infer<S>, ctx: McpToolContext): Promise<unknown>;
}

export class AgentApprovalError extends Error {}

/** Define an MCP tool. Tools that need a humanOnly permission are not allowed: agents can never approve. */
export function defineMcpTool<S extends z.ZodObject>(tool: McpTool<S>): McpTool<S> {
  if (tool.permission.humanOnly) {
    throw new AgentApprovalError(
      `MCP tool ${tool.name} uses humanOnly permission ${tool.permission.id}`,
    );
  }
  return tool;
}

/** Check the permission, validate the input, then run the tool. */
export async function callMcpTool(
  tool: McpTool,
  rawInput: unknown,
  actor: Actor,
): Promise<unknown> {
  requirePermission(actor, tool.permission);
  const input = tool.input.parse(rawInput ?? {});
  return tool.handler(input, { actor });
}
