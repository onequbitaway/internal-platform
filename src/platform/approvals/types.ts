import type { Actor } from "@/platform/auth/actor";

export type ApprovalStatus = "pending" | "approved" | "rejected" | "cancelled";
export type Decision = "approve" | "reject";

/** Approvers needed for an amount. Example: [{ minAmountCents: 0, approvers: 1 }, { minAmountCents: 500_000, approvers: 2 }]. */
export interface ApprovalPolicy {
  thresholds: readonly { minAmountCents: number; approvers: number }[];
}

export interface ApprovalDecision {
  approverId: string;
  decision: Decision;
  at: Date;
  comment?: string;
}

export interface ApprovalSubject {
  requesterId: string;
  amountCents: number;
  status: ApprovalStatus;
  decisions: readonly ApprovalDecision[];
}

export interface DecideResult {
  status: ApprovalStatus;
  decision: ApprovalDecision;
}

/**
 * The approvals engine. It is a pure state machine with no database access.
 * Rules: maker-checker (the requester can not decide), one decision for each approver,
 * N approvers at or above a threshold, and only a human actor can decide.
 */
export interface ApprovalsEngine {
  requiredApprovals(policy: ApprovalPolicy, amountCents: number): number;
  decide(
    policy: ApprovalPolicy,
    subject: ApprovalSubject,
    actor: Actor,
    decision: Decision,
    comment?: string,
  ): DecideResult;
}
