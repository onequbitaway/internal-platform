import { describe, expect, test } from "bun:test";
import { z } from "zod";
import type { Actor } from "@/platform/auth/actor";
import { ForbiddenError } from "@/platform/errors";
import { definePermission } from "@/platform/rbac";
import { AgentApprovalError, callMcpTool, defineMcpTool } from "./types";

const read = definePermission({ id: "t.read", description: "Read", roles: ["requester"] });
const approve = definePermission({
  id: "t.approve",
  description: "Approve",
  roles: ["approver"],
  humanOnly: true,
});
const agent: Actor = { type: "agent", id: "a", name: "A", roles: ["requester"] };

describe("MCP tools", () => {
  test("a tool can not use a humanOnly permission", () => {
    expect(() =>
      defineMcpTool({
        name: "t.approve",
        title: "Approve",
        description: "Approve",
        input: z.object({}),
        permission: approve,
        readOnly: false,
        handler: async () => null,
      }),
    ).toThrow(AgentApprovalError);
  });

  test("callMcpTool checks the permission and validates input", async () => {
    const tool = defineMcpTool({
      name: "t.echo",
      title: "Echo",
      description: "Echo",
      input: z.object({ n: z.number() }),
      permission: read,
      readOnly: true,
      handler: async ({ n }) => n * 2,
    });
    expect(await callMcpTool(tool, { n: 2 }, agent)).toBe(4);
    expect(callMcpTool(tool, { n: 2 }, { ...agent, roles: [] })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    expect(callMcpTool(tool, { n: "x" }, agent)).rejects.toThrow();
  });
});
