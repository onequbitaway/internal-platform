import { z } from "zod";
import { defineMcpTool } from "@/platform/mcp/types";
import { permissions } from "./permissions";
import { createRefundInput } from "./policy";
import { listPendingRefunds } from "./queries";
import { createRefundRequest } from "./service";

// Agents can read and create. There is no approve or reject tool: these permissions are humanOnly.
export const mcpTools = [
  defineMcpTool({
    name: "refunds.list_pending",
    title: "List pending refunds",
    description:
      "List the refund requests that wait for approval, oldest first. Amounts are in cents.",
    input: z.object({ limit: z.number().int().min(1).max(200).default(50) }),
    permission: permissions.read,
    readOnly: true,
    handler: async ({ limit }, { actor }) => {
      const rows = await listPendingRefunds(actor, limit);
      return rows.map((r) => ({
        id: r.id,
        customerName: r.customerName,
        paymentReference: r.paymentReference,
        amountCents: r.amountCents,
        currency: r.currency,
        reason: r.reason,
        internalNote: r.internalNote,
        requiredApprovals: r.requiredApprovals,
        requestedByName: r.requestedByName,
        createdAt: r.createdAt.toISOString(),
      }));
    },
  }),
  defineMcpTool({
    name: "refunds.create_request",
    title: "Create a refund request",
    description:
      "Create a refund request. The request starts as pending. A human approver must approve it. Amount is in cents.",
    input: createRefundInput,
    permission: permissions.create,
    readOnly: false,
    handler: async (input, { actor }) => {
      const row = await createRefundRequest(actor, input);
      return { id: row.id, status: row.status, requiredApprovals: row.requiredApprovals };
    },
  }),
];
