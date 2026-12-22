import { describe, expect, test } from "bun:test";
import type { Actor } from "@/platform/auth/actor";
import { ForbiddenError } from "@/platform/errors";
import { can, definePermission, requirePermission } from "./rbac";

const approve = definePermission({
  id: "test.approve",
  description: "Approve",
  roles: ["approver"],
  humanOnly: true,
});
const read = definePermission({
  id: "test.read",
  description: "Read",
  roles: ["requester", "approver"],
});

const human: Actor = { type: "human", id: "u1", name: "U", roles: ["approver"] };
const agent: Actor = { ...human, type: "agent" };

describe("rbac", () => {
  test("allows a role in the list", () => {
    expect(can(human, approve)).toBe(true);
    expect(can(agent, read)).toBe(true);
  });

  test("agents never get humanOnly permissions", () => {
    expect(can(agent, approve)).toBe(false);
    expect(() => requirePermission(agent, approve)).toThrow(ForbiddenError);
  });

  test("denies a role not in the list", () => {
    expect(can({ ...human, roles: ["requester"] }, approve)).toBe(false);
  });
});
