import { describe, expect, test } from "bun:test";
import type { Actor } from "@/platform/auth/actor";
import { ForbiddenError, RuleViolationError } from "@/platform/errors";
import { type ApprovalPolicy, type ApprovalSubject, approvals } from "./index";

const policy: ApprovalPolicy = {
  thresholds: [
    { minAmountCents: 0, approvers: 1 },
    { minAmountCents: 500_000, approvers: 2 },
  ],
};

const human = (id: string): Actor => ({ type: "human", id, name: id, roles: ["approver"] });
const requester = "maker";
const pending = (amountCents: number, decisions: ApprovalSubject["decisions"] = []) =>
  ({ requesterId: requester, amountCents, status: "pending", decisions }) satisfies ApprovalSubject;

describe("approvals engine", () => {
  test("1 approver below the threshold, 2 at or above it", () => {
    expect(approvals.requiredApprovals(policy, 0)).toBe(1);
    expect(approvals.requiredApprovals(policy, 499_999)).toBe(1);
    expect(approvals.requiredApprovals(policy, 500_000)).toBe(2);
    expect(approvals.requiredApprovals(policy, 9_000_000)).toBe(2);
  });

  test("the order of the thresholds is not important", () => {
    const reversed: ApprovalPolicy = { thresholds: [...policy.thresholds].reverse() };
    expect(approvals.requiredApprovals(reversed, 100)).toBe(1);
    expect(approvals.requiredApprovals(reversed, 600_000)).toBe(2);
  });

  test("a negative or fractional amount is not valid", () => {
    expect(() => approvals.requiredApprovals(policy, -1)).toThrow(RuleViolationError);
    expect(() => approvals.requiredApprovals(policy, 1.5)).toThrow(RuleViolationError);
  });

  test("below the threshold, one approval approves the request", () => {
    const r = approvals.decide(policy, pending(10_000), human("a1"), "approve", "ok");
    expect(r.status).toBe("approved");
    expect(r.decision).toMatchObject({ approverId: "a1", decision: "approve", comment: "ok" });
  });

  test("at the threshold, the request stays pending until the second approval", () => {
    const first = approvals.decide(policy, pending(500_000), human("a1"), "approve");
    expect(first.status).toBe("pending");
    const second = approvals.decide(
      policy,
      pending(500_000, [first.decision]),
      human("a2"),
      "approve",
    );
    expect(second.status).toBe("approved");
  });

  test("maker-checker: the requester can not approve", () => {
    expect(() => approvals.decide(policy, pending(100), human(requester), "approve")).toThrow(
      RuleViolationError,
    );
    expect(() => approvals.decide(policy, pending(100), human(requester), "reject")).toThrow(
      RuleViolationError,
    );
  });

  test("an approver can decide one time only", () => {
    const first = approvals.decide(policy, pending(800_000), human("a1"), "approve");
    expect(() =>
      approvals.decide(policy, pending(800_000, [first.decision]), human("a1"), "approve"),
    ).toThrow(RuleViolationError);
  });

  test("agents can never decide", () => {
    const agent: Actor = { type: "agent", id: "bot", name: "Bot", roles: ["approver", "admin"] };
    const system: Actor = { type: "system", id: "sys", name: "System", roles: ["admin"] };
    expect(() => approvals.decide(policy, pending(100), agent, "approve")).toThrow(ForbiddenError);
    expect(() => approvals.decide(policy, pending(100), agent, "reject")).toThrow(ForbiddenError);
    expect(() => approvals.decide(policy, pending(100), system, "approve")).toThrow(ForbiddenError);
  });

  test("one rejection rejects the request", () => {
    const first = approvals.decide(policy, pending(800_000), human("a1"), "approve");
    const r = approvals.decide(policy, pending(800_000, [first.decision]), human("a2"), "reject");
    expect(r.status).toBe("rejected");
  });

  test("only a pending request can change", () => {
    for (const status of ["approved", "rejected", "cancelled"] as const) {
      const subject: ApprovalSubject = { ...pending(100), status };
      expect(() => approvals.decide(policy, subject, human("a1"), "approve")).toThrow(
        RuleViolationError,
      );
    }
  });
});
