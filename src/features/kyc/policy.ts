import { z } from "zod";
import { approvals } from "@/platform/approvals";
import type { ApprovalDecision, ApprovalPolicy, Decision } from "@/platform/approvals/types";
import type { Actor } from "@/platform/auth/actor";
import { ForbiddenError, RuleViolationError } from "@/platform/errors";

export const RISK_LEVELS = ["low", "medium", "high"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];
export const CUSTOMER_TYPES = ["individual", "business"] as const;
export const CHECK_RESULTS = ["pending", "pass", "review", "fail"] as const;
export type CheckResult = (typeof CHECK_RESULTS)[number];
export const CASE_STATUSES = ["pending", "info_requested", "approved", "rejected"] as const;
export type CaseStatus = (typeof CASE_STATUSES)[number];

export const CHECKS = [
  { key: "checkIdDocument", label: "ID document" },
  { key: "checkSanctions", label: "Sanctions screening" },
  { key: "checkAddress", label: "Address" },
] as const;

export const COUNTRIES: Record<string, string> = {
  US: "United States",
  GB: "United Kingdom",
  DE: "Germany",
  FR: "France",
  NL: "Netherlands",
  IE: "Ireland",
  ES: "Spain",
  SG: "Singapore",
  AE: "United Arab Emirates",
  BR: "Brazil",
  NG: "Nigeria",
  CA: "Canada",
};

// The approvals engine counts approvers by an amount. For KYC the amount is the risk score: 0, 1 or 2.
const RISK_SCORE: Record<RiskLevel, number> = { low: 0, medium: 1, high: 2 };

export const kycPolicy: ApprovalPolicy = {
  thresholds: [
    { minAmountCents: RISK_SCORE.low, approvers: 1 },
    { minAmountCents: RISK_SCORE.high, approvers: 2 },
  ],
};

/** High risk needs 2 approvers. Low and medium risk need 1. */
export function requiredApprovalsFor(risk: RiskLevel): number {
  return approvals.requiredApprovals(kycPolicy, RISK_SCORE[risk]);
}

export interface CaseSubject {
  requesterId: string;
  riskLevel: RiskLevel;
  status: CaseStatus;
  decisions: readonly ApprovalDecision[];
}

/** Approve or reject with the shared approvals engine: maker-checker, one decision for each approver, humans only. */
export function decideCase(
  subject: CaseSubject,
  actor: Actor,
  decision: Decision,
  comment?: string,
) {
  if (subject.status !== "pending") {
    throw new RuleViolationError(
      `The case is ${subject.status}. Only a pending case can get a decision.`,
    );
  }
  return approvals.decide(
    kycPolicy,
    {
      requesterId: subject.requesterId,
      amountCents: RISK_SCORE[subject.riskLevel],
      status: "pending",
      decisions: subject.decisions,
    },
    actor,
    decision,
    comment,
  );
}

/** Send a pending case back to the submitter. The submitter can not do this on their own case. */
export function checkRequestInfo(subject: CaseSubject, actor: Actor): CaseStatus {
  if (actor.type !== "human") throw new ForbiddenError("Only a human can request information");
  if (subject.status !== "pending") {
    throw new RuleViolationError(`The case is ${subject.status}. Only a pending case can go back.`);
  }
  if (actor.id === subject.requesterId) {
    throw new RuleViolationError(
      "Maker-checker: the submitter can not request information on their own case",
    );
  }
  return "info_requested";
}

/** Only the submitter can answer a request for information. The case then goes back to pending. */
export function checkResubmit(subject: CaseSubject, actor: Actor): CaseStatus {
  if (subject.status !== "info_requested") {
    throw new RuleViolationError(
      `The case is ${subject.status}. Only a case that waits for information can go back to review.`,
    );
  }
  if (actor.id !== subject.requesterId) {
    throw new RuleViolationError("Only the submitter can answer the request for information");
  }
  return "pending";
}

const text = (max: number) => z.string().trim().min(1).max(max);

export const openCaseInput = z.object({
  customerName: text(200).describe("Full name of the person or legal name of the business"),
  customerType: z.enum(CUSTOMER_TYPES).describe("individual or business"),
  country: z
    .string()
    .refine((c) => Object.hasOwn(COUNTRIES, c), "Unknown country code")
    .describe(`ISO 3166-1 alpha-2 country code. One of: ${Object.keys(COUNTRIES).join(", ")}`),
  riskLevel: z.enum(RISK_LEVELS).describe("low, medium or high. High risk needs 2 approvers."),
  checkIdDocument: z.enum(CHECK_RESULTS).default("pending").describe("ID document check result"),
  checkSanctions: z.enum(CHECK_RESULTS).default("pending").describe("Sanctions screening result"),
  checkAddress: z.enum(CHECK_RESULTS).default("pending").describe("Address check result"),
  note: z.string().trim().max(2000).optional().describe("Optional first note for the analyst"),
});
export type OpenCaseInput = z.input<typeof openCaseInput>;

export const decideCaseInput = z.object({
  caseId: z.uuid(),
  decision: z.enum(["approve", "reject", "request_info"]),
  comment: z.string().trim().max(2000).optional(),
});
export type DecideCaseInput = z.infer<typeof decideCaseInput>;

export const caseNoteInput = z.object({ caseId: z.uuid(), body: text(2000) });
export type CaseNoteInput = z.infer<typeof caseNoteInput>;

export const AGE_BANDS = [
  { value: "1d", label: "Below 1 day", min: 0, max: 1 },
  { value: "7d", label: "1 to 7 days", min: 1, max: 8 },
  { value: "30d", label: "8 to 30 days", min: 8, max: 31 },
  { value: "old", label: "More than 30 days", min: 31, max: Number.POSITIVE_INFINITY },
] as const;

export function inAgeBand(band: string, days: number): boolean {
  const b = AGE_BANDS.find((x) => x.value === band);
  return b ? days >= b.min && days < b.max : true;
}

export function ageInDays(from: Date, now: Date = new Date()): number {
  return Math.floor((now.getTime() - from.getTime()) / 86_400_000);
}
