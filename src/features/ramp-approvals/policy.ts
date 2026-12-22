import { z } from "zod";
import type { ApprovalPolicy, ApprovalSubject } from "@/platform/approvals/types";
import type { Actor } from "@/platform/auth/actor";
import type { CardDecision, CardRequest } from "./schema";

/** The amount at which a card spend request needs a second approver: $2,500.00. */
export const TWO_APPROVER_THRESHOLD_CENTS = 250_000;

export const cardPolicy: ApprovalPolicy = {
  thresholds: [
    { minAmountCents: 0, approvers: 1 },
    { minAmountCents: TWO_APPROVER_THRESHOLD_CENTS, approvers: 2 },
  ],
};

export const decideCardInput = z.object({
  requestId: z.uuid(),
  decision: z.enum(["approve", "reject"]),
  comment: z.string().trim().max(2000).optional(),
});
export type DecideCardInput = z.infer<typeof decideCardInput>;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/**
 * Make the approvals engine input. The engine compares IDs, so this function uses the email as the ID.
 * Then maker-checker compares the requester email from Ramp with the email of the approver.
 */
export function toEngineInput(
  request: Pick<CardRequest, "requesterEmail" | "amountCents" | "status">,
  decisions: readonly Pick<CardDecision, "approverEmail" | "decision" | "at">[],
  actor: Actor,
  actorEmail: string,
): { subject: ApprovalSubject; actor: Actor } {
  return {
    subject: {
      requesterId: normalizeEmail(request.requesterEmail),
      amountCents: request.amountCents,
      status: request.status,
      decisions: decisions.map((d) => ({
        approverId: normalizeEmail(d.approverEmail),
        decision: d.decision,
        at: d.at,
      })),
    },
    actor: { ...actor, id: normalizeEmail(actorEmail) },
  };
}

/** The idempotency key for the decision that goes back to Ramp. One key for each request. */
export const decisionKey = (requestId: string) => `ramp-approvals:${requestId}:decision`;

export function formatCents(cents: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}

export const AMOUNT_BANDS = [
  { value: "small", label: "Below $500", min: 0, max: 50_000 },
  { value: "medium", label: "$500 to $2,499.99", min: 50_000, max: TWO_APPROVER_THRESHOLD_CENTS },
  {
    value: "large",
    label: "$2,500 and above (2 approvers)",
    min: TWO_APPROVER_THRESHOLD_CENTS,
    max: Number.POSITIVE_INFINITY,
  },
] as const;

export const AGE_BANDS = [
  { value: "1d", label: "Below 1 day", min: 0, max: 1 },
  { value: "7d", label: "1 to 7 days", min: 1, max: 8 },
  { value: "30d", label: "8 to 30 days", min: 8, max: 31 },
  { value: "old", label: "More than 30 days", min: 31, max: Number.POSITIVE_INFINITY },
] as const;

export function inBand(
  bands: readonly { value: string; min: number; max: number }[],
  band: string,
  n: number,
): boolean {
  const b = bands.find((x) => x.value === band);
  return b ? n >= b.min && n < b.max : true;
}

export function ageInDays(from: Date, now: Date = new Date()): number {
  return Math.floor((now.getTime() - from.getTime()) / 86_400_000);
}
