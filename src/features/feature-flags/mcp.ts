import { z } from "zod";
import { defineMcpTool } from "@/platform/mcp/types";
import { permissions } from "./permissions";
import { requestChangeInput } from "./policy";
import { listFlags } from "./queries";
import { requestProductionChange } from "./service";

// Agents can read and request. There is no approve, reject or direct change tool: a human decides.
export const mcpTools = [
  defineMcpTool({
    name: "feature-flags.list_flags",
    title: "List feature flags",
    description:
      "List the feature flags with the value in each environment and the ID of a pending production change request.",
    input: z.object({
      search: z
        .string()
        .max(100)
        .optional()
        .describe("Text to find in the key, description or owner"),
      limit: z.number().int().min(1).max(500).default(100).describe("Maximum rows"),
    }),
    permission: permissions.read,
    readOnly: true,
    handler: async (input, { actor }) => {
      const rows = await listFlags(actor, input);
      return rows.map((f) => ({
        key: f.key,
        description: f.description,
        owner: f.owner,
        values: f.values,
        pendingRequestId: f.pendingRequestId,
      }));
    },
  }),
  defineMcpTool({
    name: "feature-flags.request_production_change",
    title: "Request a production flag change",
    description:
      "Request a change to the production value of a flag. The value does not change now. A human approver must approve the request.",
    input: requestChangeInput,
    permission: permissions.requestChange,
    readOnly: false,
    handler: async (input, { actor }) => {
      const row = await requestProductionChange(actor, input);
      return {
        id: row.id,
        flagKey: row.flagKey,
        status: row.status,
        toEnabled: row.toEnabled,
        toRolloutPercent: row.toRolloutPercent,
      };
    },
  }),
];
