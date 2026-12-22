import { z } from "zod";
import { defineMcpTool } from "@/platform/mcp/types";
import { permissions } from "./permissions";
import { openCaseInput, RISK_LEVELS } from "./policy";
import { listOpenCases } from "./queries";
import { openCase } from "./service";

// Agents can read and create. There is no approve or reject tool: these permissions are humanOnly.
export const mcpTools = [
  defineMcpTool({
    name: "kyc.list_open_cases",
    title: "List open KYC cases",
    description:
      "List the KYC cases that wait for a decision or for more information, oldest first. Each case has its risk level and check results.",
    input: z.object({
      limit: z.number().int().min(1).max(200).default(50).describe("Maximum rows"),
      riskLevel: z.enum(RISK_LEVELS).optional().describe("Show only this risk level"),
    }),
    permission: permissions.read,
    readOnly: true,
    handler: async (input, { actor }) => {
      const rows = await listOpenCases(actor, input);
      return rows.map((r) => ({
        id: r.id,
        customerName: r.customerName,
        customerType: r.customerType,
        country: r.country,
        riskLevel: r.riskLevel,
        status: r.status,
        checks: {
          idDocument: r.checkIdDocument,
          sanctions: r.checkSanctions,
          address: r.checkAddress,
        },
        approvals: r.approvalCount,
        requiredApprovals: r.requiredApprovals,
        requestedByName: r.requestedByName,
        createdAt: r.createdAt.toISOString(),
      }));
    },
  }),
  defineMcpTool({
    name: "kyc.open_case",
    title: "Open a KYC case",
    description:
      "Open a KYC case for a customer identity check. The case starts as pending. A human analyst must approve it. High risk needs 2 approvers.",
    input: openCaseInput,
    permission: permissions.create,
    readOnly: false,
    handler: async (input, { actor }) => {
      const row = await openCase(actor, input);
      return { id: row.id, status: row.status, requiredApprovals: row.requiredApprovals };
    },
  }),
];
