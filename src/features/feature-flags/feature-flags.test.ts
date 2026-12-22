import { describe, expect, test } from "bun:test";
import { approvals } from "@/platform/approvals";
import type { Actor } from "@/platform/auth/actor";
import { ForbiddenError, RuleViolationError } from "@/platform/errors";
import { createFeatureRegistry } from "@/platform/features/registry";
import { callMcpTool } from "@/platform/mcp/types";
import { can } from "@/platform/rbac";
import { featureFlagsFeature } from "./manifest";
import { permissions } from "./permissions";
import {
  assertChanged,
  changeMode,
  createFlagInput,
  flagChangePolicy,
  formatValue,
  normalizeValue,
  parseRollout,
  requestChangeInput,
  sameValue,
  setValueInput,
  stateBand,
} from "./policy";

const agent: Actor = { type: "agent", id: "bot", name: "Bot", roles: ["approver", "admin"] };
const approver: Actor = { type: "human", id: "a", name: "A", roles: ["approver"] };
const requester: Actor = { type: "human", id: "r", name: "R", roles: ["requester"] };
const admin: Actor = { type: "human", id: "x", name: "X", roles: ["admin"] };

describe("feature-flags manifest", () => {
  test("registers with valid permission and tool names", () => {
    expect(() => createFeatureRegistry([featureFlagsFeature])).not.toThrow();
  });

  test("approve and reject are humanOnly", () => {
    expect(permissions.approve.humanOnly).toBe(true);
    expect(permissions.reject.humanOnly).toBe(true);
    expect(can(agent, permissions.approve)).toBe(false);
    expect(can(agent, permissions.reject)).toBe(false);
    expect(can(approver, permissions.approve)).toBe(true);
    expect(can(requester, permissions.approve)).toBe(false);
  });

  test("only admins create flags, and only approvers and admins change development and staging", () => {
    expect(can(admin, permissions.create)).toBe(true);
    expect(can(approver, permissions.create)).toBe(false);
    expect(can(approver, permissions.update)).toBe(true);
    expect(can(requester, permissions.update)).toBe(false);
    expect(can(requester, permissions.requestChange)).toBe(true);
  });

  test("the MCP tools are list_flags (read) and request_production_change (write)", () => {
    const tools = featureFlagsFeature.mcpTools.map((t) => [t.name, t.readOnly, t.permission.id]);
    expect(tools).toEqual([
      ["feature-flags.list_flags", true, "feature-flags.read"],
      ["feature-flags.request_production_change", false, "feature-flags.request_change"],
    ]);
    expect(featureFlagsFeature.mcpTools.some((t) => t.permission.humanOnly)).toBe(false);
  });

  test("an MCP call with no request role fails before it touches the database", async () => {
    const tool = featureFlagsFeature.mcpTools.find(
      (t) => t.name === "feature-flags.request_production_change",
    );
    if (!tool) throw new Error("tool missing");
    const noRole: Actor = { type: "agent", id: "b", name: "B", roles: [] };
    expect(callMcpTool(tool, {}, noRole)).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("feature flag rules", () => {
  test("only production needs approval", () => {
    expect(changeMode("development")).toBe("direct");
    expect(changeMode("staging")).toBe("direct");
    expect(changeMode("production")).toBe("approval");
  });

  test("the direct change input refuses production", () => {
    const ok = { flagKey: "payments.rtp-rail", environment: "staging", enabled: true };
    expect(setValueInput.safeParse(ok).success).toBe(true);
    expect(setValueInput.safeParse({ ...ok, environment: "production" }).success).toBe(false);
  });

  test("normalizes the value: off has no rollout, 100% is all traffic", () => {
    expect(normalizeValue({ enabled: false, rolloutPercent: 40 })).toEqual({
      enabled: false,
      rolloutPercent: null,
    });
    expect(normalizeValue({ enabled: true, rolloutPercent: 100 })).toEqual({
      enabled: true,
      rolloutPercent: null,
    });
    expect(normalizeValue({ enabled: true, rolloutPercent: 25 }).rolloutPercent).toBe(25);
  });

  test("a change to the same value is refused", () => {
    expect(
      sameValue({ enabled: true, rolloutPercent: 100 }, { enabled: true, rolloutPercent: null }),
    ).toBe(true);
    expect(() =>
      assertChanged(
        { enabled: false, rolloutPercent: null },
        { enabled: false, rolloutPercent: 10 },
      ),
    ).toThrow(RuleViolationError);
    expect(() =>
      assertChanged({ enabled: true, rolloutPercent: 25 }, { enabled: true, rolloutPercent: 50 }),
    ).not.toThrow();
  });

  test("state bands and labels", () => {
    expect(stateBand({ enabled: true, rolloutPercent: null })).toBe("on");
    expect(stateBand({ enabled: true, rolloutPercent: 5 })).toBe("rollout");
    expect(stateBand({ enabled: false, rolloutPercent: 5 })).toBe("off");
    expect(formatValue({ enabled: true, rolloutPercent: 5 })).toBe("On for 5%");
  });

  test("parses the rollout field", () => {
    expect(parseRollout("")).toBeNull();
    expect(parseRollout("25")).toBe(25);
    expect(parseRollout("25%")).toBe(25);
    expect(parseRollout("101")).toBeNaN();
    expect(parseRollout("2.5")).toBeNaN();
    expect(parseRollout("-1")).toBeNaN();
    expect(parseRollout("%")).toBeNaN();
  });

  test("validates the flag key", () => {
    const ok = { key: "payments.instant-payouts", description: "D", owner: "Payments" };
    expect(createFlagInput.safeParse(ok).success).toBe(true);
    for (const key of ["Payments.X", "new", "a..b", "-abc", "ab"]) {
      expect(createFlagInput.safeParse({ ...ok, key }).success).toBe(false);
    }
  });

  test("a production change request needs a reason and a valid rollout", () => {
    const ok = { flagKey: "payments.rtp-rail", enabled: true, rolloutPercent: 10, reason: "Pilot" };
    expect(requestChangeInput.safeParse(ok).success).toBe(true);
    expect(requestChangeInput.safeParse({ ...ok, reason: " " }).success).toBe(false);
    expect(requestChangeInput.safeParse({ ...ok, rolloutPercent: 101 }).success).toBe(false);
  });
});

describe("production approval (maker-checker, 1 approver)", () => {
  const subject = {
    requesterId: requester.id,
    amountCents: 0,
    status: "pending" as const,
    decisions: [],
  };

  test("one approval from a different human approves the change", () => {
    expect(approvals.requiredApprovals(flagChangePolicy, 0)).toBe(1);
    expect(approvals.decide(flagChangePolicy, subject, approver, "approve").status).toBe(
      "approved",
    );
    expect(approvals.decide(flagChangePolicy, subject, approver, "reject").status).toBe("rejected");
  });

  test("the requester can not decide their own request", () => {
    const self: Actor = { ...approver, id: requester.id };
    expect(() => approvals.decide(flagChangePolicy, subject, self, "approve")).toThrow(
      RuleViolationError,
    );
  });

  test("an agent can never decide", () => {
    expect(() => approvals.decide(flagChangePolicy, subject, agent, "approve")).toThrow(
      ForbiddenError,
    );
  });

  test("a decided request can not change", () => {
    expect(() =>
      approvals.decide(flagChangePolicy, { ...subject, status: "approved" }, approver, "reject"),
    ).toThrow(RuleViolationError);
  });
});
