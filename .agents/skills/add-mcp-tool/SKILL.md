---

name: add-mcp-tool
description: Add an MCP tool to a feature so that agents can read or create data. Use it to give an agent access to a feature through /api/mcp.
---

# Add an MCP tool

A feature registers its MCP tools in its manifest. The MCP endpoint at `/api/mcp` serves all tools from the registry. A tool uses the same permission check and audit log as the UI. The audit row records the actor type `agent`.

## Steps

1. Open `src/features/<id>/mcp.ts`.
2. Add a tool with `defineMcpTool`.
3. Set the name to `<feature id>.<verb>_<noun>`, for example `refunds.list_pending`.
4. Write the `title` and the `description` for an agent.
5. Set `input` to a Zod object. Give each field a `.describe()` text.
6. Set `permission` to a permission from `permissions.ts`.
7. Set `readOnly` to `true` for a read. Set it to `false` for a write.
8. In the `handler`, call the function in `service.ts` or `queries.ts`. Do not write new logic in the handler.
9. Make sure that the service function calls `requirePermission` and `withAudit`.
10. Make sure that `mcpTools` from `mcp.ts` is in the manifest.
11. Add a test that calls the tool with `callMcpTool` and an actor of type `agent`.
12. Run `mise run lint`, `mise run typecheck` and `mise run test`.
13. Add a Mermaid diagram of the request path to the PR description.
14. Open one PR for the tool. Use the PR template.

## Rules

- An agent can create and read. An agent can never approve or reject.
- Do not use a `humanOnly` permission. `defineMcpTool` throws an error for it.
- Do not use MCP to connect to a system of record. Use a typed integration client.

## Diagram example

```mermaid
flowchart LR
  Agent -->|MCP call| Endpoint["/api/mcp"] --> Registry["Feature registry"] --> Tool["refunds.list_pending"]
  Tool --> Check["requirePermission"] --> Service["queries.ts"] --> DB[(Postgres)]
```

## Example

```ts
defineMcpTool({
  name: "refunds.list_pending",
  title: "List pending refunds",
  description: "List refund requests that wait for approval.",
  input: z.object({ limit: z.number().int().max(100).default(50).describe("Maximum rows") }),
  permission: permissions.read,
  readOnly: true,
  handler: async (input, { actor }) => listPendingRefunds(actor, input),
});
```
