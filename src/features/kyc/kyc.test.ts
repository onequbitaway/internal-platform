import { describe, expect, test } from "bun:test";
import type { Actor } from "@/platform/auth/actor";
import { ForbiddenError, RuleViolationError } from "@/platform/errors";
import { createFeatureRegistry } from "@/platform/features/registry";
import { callMcpTool } from "@/platform/mcp/types";
import { can } from "@/platform/rbac";
import { kycFeature } from "./manifest";
import { permissions } from "./permissions";
import {
  type CaseSubject,
  checkRequestInfo,
  checkResubmit,
  decideCase,
  inAgeBand,
  openCaseInput,
  requiredApprovalsFor,
} from "./policy";

const agent: Actor = { type: "agent", id: "bot", name: "Bot", roles: ["approver", "admin"] };
const maker: Actor = { type: "human", id: "m", name: "M", roles: ["requester", "approver"] };
const a1: Actor = { type: "human", id: "a1", name: "A1", roles: ["approver"] };
const a2: Actor = { type: "human", id: "a2", name: "A2", roles: ["approver"] };
const requester: Actor = { type: "human", id: "r", name: "R", roles: ["requester"] };

const subject = (over: Partial<CaseSubject> = {}): CaseSubject => ({
  requesterId: maker.id,
  riskLevel: "low",
  status: "pending",
  decisions: [],
  ...over,
});

describe("kyc manifest", () => {
  test("registers with valid permission and tool names", () => {
    expect(() => createFeatureRegistry([kycFeature])).not.toThrow();
  });

  test("approve and reject are humanOnly", () => {
    expect(permissions.approve.humanOnly).toBe(true);
    expect(permissions.reject.humanOnly).toBe(true);
    expect(can(agent, permissions.approve)).toBe(false);
    expect(can(agent, permissions.reject)).toBe(false);
    expect(can(a1, permissions.approve)).toBe(true);
    expect(can(requester, permissions.approve)).toBe(false);
    expect(can(requester, permissions.requestInfo)).toBe(false);
  });

  test("the MCP tools are list_open_cases (read) and open_case (write)", () => {
    const tools = kycFeature.mcpTools.map((t) => [t.name, t.readOnly, t.permission.id]);
    expect(tools).toEqual([
      ["kyc.list_open_cases", true, "kyc.read"],
      ["kyc.open_case", false, "kyc.create"],
    ]);
  });

  test("an MCP call with no create role fails before it touches the database", async () => {
    const tool = kycFeature.mcpTools.find((t) => t.name === "kyc.open_case");
    if (!tool) throw new Error("tool missing");
    const readOnlyAgent: Actor = { type: "agent", id: "b", name: "B", roles: ["approver"] };
    expect(callMcpTool(tool, {}, readOnlyAgent)).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("kyc decision rules", () => {
  test("high risk needs 2 approvers, low and medium need 1", () => {
    expect(requiredApprovalsFor("low")).toBe(1);
    expect(requiredApprovalsFor("medium")).toBe(1);
    expect(requiredApprovalsFor("high")).toBe(2);
  });

  test("one approval closes a medium-risk case", () => {
    expect(decideCase(subject({ riskLevel: "medium" }), a1, "approve").status).toBe("approved");
  });

  test("a high-risk case stays pending until the second approver", () => {
    const first = decideCase(subject({ riskLevel: "high" }), a1, "approve");
    expect(first.status).toBe("pending");
    const second = decideCase(
      subject({ riskLevel: "high", decisions: [first.decision] }),
      a2,
      "approve",
    );
    expect(second.status).toBe("approved");
    expect(() =>
      decideCase(subject({ riskLevel: "high", decisions: [first.decision] }), a1, "approve"),
    ).toThrow(RuleViolationError);
  });

  test("one rejection closes the case", () => {
    expect(decideCase(subject({ riskLevel: "high" }), a1, "reject").status).toBe("rejected");
  });

  test("maker-checker: the submitter can not decide or request information", () => {
    expect(() => decideCase(subject(), maker, "approve")).toThrow(RuleViolationError);
    expect(() => checkRequestInfo(subject(), maker)).toThrow(RuleViolationError);
  });

  test("an agent can not decide or request information", () => {
    expect(() => decideCase(subject(), agent, "approve")).toThrow(ForbiddenError);
    expect(() => checkRequestInfo(subject(), agent)).toThrow(ForbiddenError);
  });

  test("request information sends the case back. Only the submitter can resubmit", () => {
    expect(checkRequestInfo(subject(), a1)).toBe("info_requested");
    const waiting = subject({ status: "info_requested" });
    expect(() => decideCase(waiting, a1, "approve")).toThrow(RuleViolationError);
    expect(() => checkRequestInfo(waiting, a1)).toThrow(RuleViolationError);
    expect(() => checkResubmit(waiting, a1)).toThrow(RuleViolationError);
    expect(checkResubmit(waiting, maker)).toBe("pending");
    expect(() => checkResubmit(subject(), maker)).toThrow(RuleViolationError);
  });

  test("a closed case can not change", () => {
    expect(() => decideCase(subject({ status: "approved" }), a1, "reject")).toThrow(
      RuleViolationError,
    );
  });

  test("the input schema checks the country and the risk level", () => {
    const ok = {
      customerName: "Jordan Ellis",
      customerType: "individual",
      country: "US",
      riskLevel: "low",
    };
    expect(openCaseInput.parse(ok).checkSanctions).toBe("pending");
    expect(openCaseInput.safeParse({ ...ok, country: "XX" }).success).toBe(false);
    expect(openCaseInput.safeParse({ ...ok, country: "toString" }).success).toBe(false);
    expect(openCaseInput.safeParse({ ...ok, riskLevel: "extreme" }).success).toBe(false);
    expect(openCaseInput.safeParse({ ...ok, customerName: " " }).success).toBe(false);
  });

  test("age filter bands", () => {
    expect(inAgeBand("1d", 0)).toBe(true);
    expect(inAgeBand("7d", 7)).toBe(true);
    expect(inAgeBand("30d", 7)).toBe(false);
    expect(inAgeBand("old", 31)).toBe(true);
  });
});
