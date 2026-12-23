import { describe, expect, test } from "bun:test";
import { formatAge, formatDetailValue, humanizeAction, humanizeKey, initials } from "./format";

describe("format", () => {
  test("formatAge", () => {
    expect(formatAge(0)).toBe("Today");
    expect(formatAge(5)).toBe("5d ago");
  });
  test("initials", () => {
    expect(initials("Avery Approver")).toBe("AA");
    expect(initials("admin")).toBe("A");
    expect(initials("  ")).toBe("?");
  });
  test("humanizeAction", () => {
    expect(humanizeAction("kyc.case.approval_recorded")).toBe("Case approval recorded");
    expect(humanizeAction("refunds.request.approved")).toBe("Request approved");
    expect(humanizeAction("created")).toBe("Created");
  });
  test("humanizeKey and formatDetailValue", () => {
    expect(humanizeKey("amountCents")).toBe("Amount");
    expect(humanizeKey("amount_cents")).toBe("Amount");
    expect(formatDetailValue("amount_cents", 1850000)).toBe("$18,500.00");
    expect(formatDetailValue("amountCents", 1050, "EUR")).toBe("€10.50");
    expect(formatDetailValue("amountCents", 1050, "JPY")).toBe("¥10.50");
    expect(formatDetailValue("amountCents", 1050, "x")).toBe("10.50 x");
    expect(humanizeKey("requiredApprovals")).toBe("Required approvals");
    expect(formatDetailValue("amountCents", 600000)).toBe("$6,000.00");
    expect(formatDetailValue("enabled", true)).toBe("yes");
    expect(formatDetailValue("x", null)).toBe("none");
    expect(formatDetailValue("to", { enabled: true, rolloutPercent: 35 })).toBe(
      "enabled yes, rollout percent 35",
    );
    expect(formatDetailValue("x", [1, 2])).toBe("[1,2]");
  });
});
