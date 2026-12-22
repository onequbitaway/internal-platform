import type { ApprovalsEngine } from "./types";

export * from "./types";

// Stub. Child session A implements the rules and the tests in this folder.
export const approvals: ApprovalsEngine = {
  requiredApprovals() {
    throw new Error("approvals.requiredApprovals: not implemented");
  },
  decide() {
    throw new Error("approvals.decide: not implemented");
  },
};
