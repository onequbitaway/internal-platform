import { z } from "zod";
import type { ApprovalPolicy } from "@/platform/approvals/types";

/** The amount at which a refund needs a second approver: $5,000.00. */
export const TWO_APPROVER_THRESHOLD_CENTS = 500_000;

export const refundPolicy: ApprovalPolicy = {
  thresholds: [
    { minAmountCents: 0, approvers: 1 },
    { minAmountCents: TWO_APPROVER_THRESHOLD_CENTS, approvers: 2 },
  ],
};

export const createRefundInput = z.object({
  customerName: z.string().trim().min(1).max(200),
  customerEmail: z.email().max(200),
  paymentReference: z.string().trim().min(1).max(100),
  amountCents: z.number().int().positive().max(100_000_000),
  reason: z.string().trim().min(1).max(2000),
  internalNote: z.string().trim().max(2000).optional(),
});
export type CreateRefundInput = z.infer<typeof createRefundInput>;

export const decideRefundInput = z.object({
  refundId: z.uuid(),
  decision: z.enum(["approve", "reject"]),
  comment: z.string().trim().max(2000).optional(),
});
export type DecideRefundInput = z.infer<typeof decideRefundInput>;

export function formatCents(cents: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}

/** Parse a dollar amount such as "1,250.50" to cents. A comma must separate groups of 3 digits. Return NaN when the text is not valid. */
export function parseDollars(text: string): number {
  const clean = text.trim().replace(/^\$/, "");
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(clean)) return Number.NaN;
  return Math.round(Number(clean.replaceAll(",", "")) * 100);
}

export const AMOUNT_BANDS = [
  { value: "small", label: "Below $500", min: 0, max: 50_000 },
  { value: "medium", label: "$500 to $4,999.99", min: 50_000, max: TWO_APPROVER_THRESHOLD_CENTS },
  {
    value: "large",
    label: "$5,000 and above (2 approvers)",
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
