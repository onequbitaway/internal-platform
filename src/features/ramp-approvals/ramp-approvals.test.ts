import { describe, expect, test } from "bun:test";
import { approvals } from "@/platform/approvals";
import type { Actor } from "@/platform/auth/actor";
import { ForbiddenError, RuleViolationError } from "@/platform/errors";
import { createFeatureRegistry } from "@/platform/features/registry";
import { callMcpTool } from "@/platform/mcp/types";
import { can } from "@/platform/rbac";
import { rampApprovalsFeature } from "./manifest";
import { permissions } from "./permissions";
import {
  AGE_BANDS,
  AMOUNT_BANDS,
  cardPolicy,
  decisionKey,
  inBand,
  TWO_APPROVER_THRESHOLD_CENTS,
  toEngineInput,
} from "./policy";
import { RAMP_WEBHOOK_ACTOR } from "./service";

const agent: Actor = { type: "agent", id: "bot", name: "Bot", roles: ["approver", "admin"] };
const avery: Actor = { type: "human", id: "usr_approver", name: "Avery", roles: ["approver"] };
const blake: Actor = { type: "human", id: "usr_approver2", name: "Blake", roles: ["approver"] };

const request = (amountCents: number, requesterEmail = "priya.shah@contoso.example") => ({
  requesterEmail,
  amountCents,
  status: "pending" as const,
});

function decide(
  amountCents: number,
  actor: Actor,
  email: string,
  decision: "approve" | "reject",
  prior: { approverEmail: string; decision: "approve" | "reject"; at: Date }[] = [],
  requesterEmail?: string,
) {
  const e = toEngineInput(request(amountCents, requesterEmail), prior, actor, email);
  return approvals.decide(cardPolicy, e.subject, e.actor, decision);
}

describe("ramp-approvals manifest", () => {
  test("registers with valid permission and tool names", () => {
    expect(() => createFeatureRegistry([rampApprovalsFeature])).not.toThrow();
  });

  test("subscribes to the Ramp external approval event", () => {
    expect(rampApprovalsFeature.webhooks.map((w) => [w.integration, w.event])).toEqual([
      ["ramp", "blank_canvas.external_approval.requested"],
    ]);
  });

  test("approve and reject are humanOnly", () => {
    expect(permissions.approve.humanOnly).toBe(true);
    expect(permissions.reject.humanOnly).toBe(true);
    expect(can(agent, permissions.approve)).toBe(false);
    expect(can(RAMP_WEBHOOK_ACTOR, permissions.approve)).toBe(false);
    expect(can(RAMP_WEBHOOK_ACTOR, permissions.create)).toBe(true);
    expect(can(avery, permissions.approve)).toBe(true);
  });

  test("the only MCP tool is list_pending, and it reads", async () => {
    const tools = rampApprovalsFeature.mcpTools.map((t) => [t.name, t.readOnly, t.permission.id]);
    expect(tools).toEqual([["ramp-approvals.list_pending", true, "ramp-approvals.read"]]);
    const tool = rampApprovalsFeature.mcpTools[0];
    if (!tool) throw new Error("tool missing");
    const noRole: Actor = { type: "agent", id: "b", name: "B", roles: [] };
    expect(callMcpTool(tool, {}, noRole)).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("card approval rules", () => {
  test("1 approver below $2,500, 2 at or above it", () => {
    expect(TWO_APPROVER_THRESHOLD_CENTS).toBe(250_000);
    expect(approvals.requiredApprovals(cardPolicy, 249_999)).toBe(1);
    expect(approvals.requiredApprovals(cardPolicy, 250_000)).toBe(2);
    expect(decide(249_999, avery, "approver@contoso.example", "approve").status).toBe("approved");
    const first = decide(250_000, avery, "approver@contoso.example", "approve");
    expect(first.status).toBe("pending");
    const prior = [
      { approverEmail: "approver@contoso.example", decision: "approve" as const, at: new Date() },
    ];
    expect(decide(250_000, blake, "approver2@contoso.example", "approve", prior).status).toBe(
      "approved",
    );
  });

  test("maker-checker compares the requester email, without case", () => {
    expect(() =>
      decide(10_000, avery, "Approver@Contoso.example", "approve", [], "approver@contoso.example"),
    ).toThrow(RuleViolationError);
    expect(() =>
      decide(10_000, avery, "approver@contoso.example", "reject", [], "APPROVER@contoso.example"),
    ).toThrow(RuleViolationError);
  });

  test("the same approver can not decide two times", () => {
    const prior = [
      { approverEmail: "approver@contoso.example", decision: "approve" as const, at: new Date() },
    ];
    expect(() => decide(900_000, avery, "approver@contoso.example", "approve", prior)).toThrow(
      RuleViolationError,
    );
  });

  test("one rejection rejects the request", () => {
    const prior = [
      { approverEmail: "approver@contoso.example", decision: "approve" as const, at: new Date() },
    ];
    expect(decide(900_000, blake, "approver2@contoso.example", "reject", prior).status).toBe(
      "rejected",
    );
  });

  test("an agent can not decide", () => {
    expect(() => decide(100, agent, "bot@contoso.example", "approve")).toThrow(ForbiddenError);
  });

  test("the decision key is stable for each request", () => {
    expect(decisionKey("abc")).toBe("ramp-approvals:abc:decision");
  });

  test("amount and age filter bands", () => {
    expect(inBand(AMOUNT_BANDS, "small", 49_999)).toBe(true);
    expect(inBand(AMOUNT_BANDS, "medium", 249_999)).toBe(true);
    expect(inBand(AMOUNT_BANDS, "large", 250_000)).toBe(true);
    expect(inBand(AGE_BANDS, "7d", 7)).toBe(true);
    expect(inBand(AGE_BANDS, "old", 31)).toBe(true);
  });
});
