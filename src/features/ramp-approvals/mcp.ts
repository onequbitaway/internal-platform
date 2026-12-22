import { z } from "zod";
import { defineMcpTool } from "@/platform/mcp/types";
import { permissions } from "./permissions";
import { listPendingCardRequests } from "./queries";

// Agents can only read. There is no approve or reject tool: these permissions are humanOnly.
export const mcpTools = [
  defineMcpTool({
    name: "ramp-approvals.list_pending",
    title: "List pending card approvals",
    description:
      "List the Ramp card spend requests that wait for approval, oldest first. Amounts are in cents.",
    input: z.object({
      limit: z.number().int().min(1).max(200).default(50).describe("Maximum number of rows"),
    }),
    permission: permissions.read,
    readOnly: true,
    handler: async ({ limit }, { actor }) => {
      const rows = await listPendingCardRequests(actor, limit);
      return rows.map((r) => ({
        id: r.id,
        rampRequestId: r.rampRequestId,
        title: r.title,
        amountCents: r.amountCents,
        currency: r.currency,
        requesterEmail: r.requesterEmail,
        approvals: r.approvalCount,
        requiredApprovals: r.requiredApprovals,
        url: r.url,
        createdAt: r.createdAt.toISOString(),
      }));
    },
  }),
];
