import type { Actor } from "@/platform/auth/actor";
import { ForbiddenError, RuleViolationError } from "@/platform/errors";
import type {
  ApprovalDecision,
  ApprovalPolicy,
  ApprovalSubject,
  ApprovalsEngine,
  DecideResult,
  Decision,
} from "./types";

export * from "./types";

/** Use the threshold with the highest minimum amount that the amount reaches. */
function requiredApprovals(policy: ApprovalPolicy, amountCents: number): number {
  if (!Number.isInteger(amountCents) || amountCents < 0) {
    throw new RuleViolationError(`Amount must be a positive whole number of cents: ${amountCents}`);
  }
  let required = 1;
  let best = Number.NEGATIVE_INFINITY;
  for (const t of policy.thresholds) {
    if (amountCents >= t.minAmountCents && t.minAmountCents >= best) {
      best = t.minAmountCents;
      required = t.approvers;
    }
  }
  return Math.max(1, required);
}

function decide(
  policy: ApprovalPolicy,
  subject: ApprovalSubject,
  actor: Actor,
  decision: Decision,
  comment?: string,
): DecideResult {
  if (actor.type !== "human") {
    throw new ForbiddenError(`Only a human can approve or reject. Actor type: ${actor.type}`);
  }
  if (subject.status !== "pending") {
    throw new RuleViolationError(
      `The request is ${subject.status}. Only a pending request can change.`,
    );
  }
  if (actor.id === subject.requesterId) {
    throw new RuleViolationError(
      "Maker-checker: the requester can not approve or reject the request",
    );
  }
  if (subject.decisions.some((d) => d.approverId === actor.id)) {
    throw new RuleViolationError("This approver has a decision on this request");
  }

  const result: ApprovalDecision = { approverId: actor.id, decision, at: new Date() };
  if (comment) result.comment = comment;

  if (decision === "reject") return { status: "rejected", decision: result };

  const approvals = subject.decisions.filter((d) => d.decision === "approve").length + 1;
  const status =
    approvals >= requiredApprovals(policy, subject.amountCents) ? "approved" : "pending";
  return { status, decision: result };
}

/** The approvals engine. It is a pure state machine. The caller saves the result and the audit row. */
export const approvals: ApprovalsEngine = { requiredApprovals, decide };
