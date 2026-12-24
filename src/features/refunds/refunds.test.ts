import { describe, expect, test } from "bun:test";
import { approvals } from "@/platform/approvals";
import type { Actor } from "@/platform/auth/actor";
import { ForbiddenError } from "@/platform/errors";
import { createFeatureRegistry } from "@/platform/features/registry";
import { callMcpTool } from "@/platform/mcp/types";
import { can } from "@/platform/rbac";
import { refundsFeature } from "./manifest";
import { permissions } from "./permissions";
import {
  AGE_BANDS,
  AMOUNT_BANDS,
  ageInDays,
  createRefundInput,
  inBand,
  parseDollars,
  refundPolicy,
  TWO_APPROVER_THRESHOLD_CENTS,
} from "./policy";

const agent: Actor = { type: "agent", id: "bot", name: "Bot", roles: ["approver", "admin"] };
const approver: Actor = { type: "human", id: "a", name: "A", roles: ["approver"] };
const requester: Actor = { type: "human", id: "r", name: "R", roles: ["requester"] };

describe("refunds manifest", () => {
  test("registers with valid permission and tool names", () => {
    expect(() => createFeatureRegistry([refundsFeature])).not.toThrow();
  });

  test("approve and reject are humanOnly", () => {
    expect(permissions.approve.humanOnly).toBe(true);
    expect(permissions.reject.humanOnly).toBe(true);
    expect(can(agent, permissions.approve)).toBe(false);
    expect(can(agent, permissions.reject)).toBe(false);
    expect(can(approver, permissions.approve)).toBe(true);
    expect(can(requester, permissions.approve)).toBe(false);
  });

  test("the MCP tools are list_pending (read) and create_request (write)", () => {
    const tools = refundsFeature.mcpTools.map((t) => [t.name, t.readOnly, t.permission.id]);
    expect(tools).toEqual([
      ["refunds.list_pending", true, "refunds.read"],
      ["refunds.create_request", false, "refunds.create"],
    ]);
    expect(refundsFeature.mcpTools.some((t) => t.permission.humanOnly)).toBe(false);
  });

  test("an MCP call with no create role fails before it touches the database", async () => {
    const tool = refundsFeature.mcpTools.find((t) => t.name === "refunds.create_request");
    if (!tool) throw new Error("tool missing");
    const readOnlyAgent: Actor = { type: "agent", id: "b", name: "B", roles: ["approver"] };
    expect(callMcpTool(tool, {}, readOnlyAgent)).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("refund policy", () => {
  test("1 approver below $5,000, 2 at or above it", () => {
    expect(TWO_APPROVER_THRESHOLD_CENTS).toBe(500_000);
    expect(approvals.requiredApprovals(refundPolicy, 499_999)).toBe(1);
    expect(approvals.requiredApprovals(refundPolicy, 500_000)).toBe(2);
  });

  test("parses dollar amounts to cents", () => {
    expect(parseDollars("1,250.50")).toBe(125_050);
    expect(parseDollars("$12")).toBe(1_200);
    expect(parseDollars("0.5")).toBe(50);
    expect(parseDollars("12.345")).toBeNaN();
    expect(parseDollars("abc")).toBeNaN();
    expect(parseDollars("50,00")).toBeNaN();
    expect(parseDollars("1,2345")).toBeNaN();
    expect(parseDollars("12,345,678.90")).toBe(1_234_567_890);
  });

  test("the input schema rejects a zero amount and a bad email", () => {
    const ok = {
      customerName: "Acme",
      customerEmail: "a@acme.example",
      paymentReference: "pay_1",
      amountCents: 100,
      reason: "Duplicate",
    };
    expect(createRefundInput.safeParse(ok).success).toBe(true);
    expect(createRefundInput.safeParse({ ...ok, internalNote: "  Checked invoice  " })).toEqual({
      success: true,
      data: { ...ok, internalNote: "Checked invoice" },
    });
    expect(createRefundInput.safeParse({ ...ok, internalNote: "" }).success).toBe(true);
    expect(createRefundInput.safeParse({ ...ok, internalNote: "x".repeat(2001) }).success).toBe(
      false,
    );
    expect(createRefundInput.safeParse({ ...ok, amountCents: 0 }).success).toBe(false);
    expect(createRefundInput.safeParse({ ...ok, amountCents: Number.NaN }).success).toBe(false);
    expect(createRefundInput.safeParse({ ...ok, customerEmail: "x" }).success).toBe(false);
  });

  test("amount and age filter bands", () => {
    expect(inBand(AMOUNT_BANDS, "small", 49_999)).toBe(true);
    expect(inBand(AMOUNT_BANDS, "medium", 50_000)).toBe(true);
    expect(inBand(AMOUNT_BANDS, "medium", 500_000)).toBe(false);
    expect(inBand(AMOUNT_BANDS, "large", 500_000)).toBe(true);
    expect(inBand(AGE_BANDS, "1d", 0)).toBe(true);
    expect(inBand(AGE_BANDS, "7d", 7)).toBe(true);
    expect(inBand(AGE_BANDS, "old", 31)).toBe(true);
    const now = new Date("2026-01-10T00:00:00Z");
    expect(ageInDays(new Date("2026-01-01T12:00:00Z"), now)).toBe(8);
  });
});
