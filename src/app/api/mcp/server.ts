import type { AuthInfo } from "@modelcontextprotocol/server";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { UnauthenticatedError } from "@/platform/errors";
import { callMcpTool, type McpTool } from "@/platform/mcp/types";
import { actorFromAuthInfo } from "./dev-auth";

export type VerifyToken = (
  req: Request,
  token?: string,
) => AuthInfo | undefined | Promise<AuthInfo | undefined>;

function toolResult(value: unknown, isError = false) {
  const text = typeof value === "string" ? value : (JSON.stringify(value, null, 2) ?? "null");
  return { content: [{ type: "text" as const, text }], isError };
}

/**
 * Make the /api/mcp request handler.
 * Each tool runs through callMcpTool, so the permission check and the audit log are the same as in the UI.
 */
export function createPlatformMcpHandler(tools: readonly McpTool[], verifyToken: VerifyToken) {
  const handler = createMcpHandler(
    (server) => {
      for (const tool of tools) {
        server.registerTool(
          tool.name,
          {
            title: tool.title,
            description: tool.description,
            inputSchema: tool.input,
            annotations: { readOnlyHint: tool.readOnly, destructiveHint: false },
          },
          async (args, ctx) => {
            try {
              const actor = actorFromAuthInfo(ctx.http?.authInfo);
              if (!actor) throw new UnauthenticatedError("The MCP request has no agent actor");
              return toolResult(await callMcpTool(tool, args, actor));
            } catch (error) {
              return toolResult(error instanceof Error ? error.message : String(error), true);
            }
          },
        );
      }
    },
    {
      serverInfo: { name: "internal-platform", version: "0.1.0" },
      // Declare the tools capability, so that tools/list works when the registry has no tools.
      capabilities: { tools: {} },
    },
  );
  return withMcpAuth(handler, verifyToken, { required: true });
}
