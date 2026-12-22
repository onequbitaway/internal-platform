import { z } from "zod";
import type { ApprovalPolicy } from "@/platform/approvals/types";
import { RuleViolationError } from "@/platform/errors";

export const ENVIRONMENTS = ["development", "staging", "production"] as const;
export type Environment = (typeof ENVIRONMENTS)[number];

/** A production change needs 1 approver. The approver must not be the requester. */
export const flagChangePolicy: ApprovalPolicy = {
  thresholds: [{ minAmountCents: 0, approvers: 1 }],
};

/** Development and staging changes apply at once. A production change needs an approved request. */
export function changeMode(environment: Environment): "direct" | "approval" {
  return environment === "production" ? "approval" : "direct";
}

export interface FlagState {
  enabled: boolean;
  /** Null means all traffic. */
  rolloutPercent: number | null;
}

/** A flag that is off has no rollout. A rollout of 100% is the same as all traffic. */
export function normalizeValue(value: FlagState): FlagState {
  if (!value.enabled) return { enabled: false, rolloutPercent: null };
  const pct = value.rolloutPercent;
  return { enabled: true, rolloutPercent: pct === null || pct >= 100 ? null : pct };
}

export function sameValue(a: FlagState, b: FlagState): boolean {
  const x = normalizeValue(a);
  const y = normalizeValue(b);
  return x.enabled === y.enabled && x.rolloutPercent === y.rolloutPercent;
}

/** Throw when the new value is the same as the current value. */
export function assertChanged(current: FlagState, next: FlagState): void {
  if (sameValue(current, next)) {
    throw new RuleViolationError(`The flag already has the value ${formatValue(next)}`);
  }
}

export type StateBand = "on" | "rollout" | "off";

export function stateBand(value: FlagState): StateBand {
  const v = normalizeValue(value);
  if (!v.enabled) return "off";
  return v.rolloutPercent === null ? "on" : "rollout";
}

export const STATE_BANDS = [
  { value: "on", label: "On" },
  { value: "rollout", label: "Partial rollout" },
  { value: "off", label: "Off" },
] as const;

export function formatValue(value: FlagState): string {
  const v = normalizeValue(value);
  if (!v.enabled) return "Off";
  return v.rolloutPercent === null ? "On" : `On for ${v.rolloutPercent}%`;
}

const RESERVED_KEYS = new Set(["new"]);

export const flagKey = z
  .string()
  .trim()
  .min(3)
  .max(100)
  .regex(/^[a-z][a-z0-9]*([._-][a-z0-9]+)*$/, "Use lowercase letters, digits, dots and hyphens")
  .refine((k) => !RESERVED_KEYS.has(k), "This key is reserved")
  .describe("The flag key, for example payments.instant-payouts");

const rolloutPercent = z
  .number()
  .int()
  .min(0)
  .max(100)
  .nullable()
  .default(null)
  .describe("The percent of traffic that gets the flag. Null means all traffic.");

export const createFlagInput = z.object({
  key: flagKey,
  description: z.string().trim().min(1).max(500),
  owner: z.string().trim().min(1).max(100),
});
export type CreateFlagInput = z.input<typeof createFlagInput>;

export const setValueInput = z.object({
  flagKey,
  environment: z.enum(["development", "staging"]),
  enabled: z.boolean(),
  rolloutPercent,
});
export type SetValueInput = z.input<typeof setValueInput>;

export const requestChangeInput = z.object({
  flagKey,
  enabled: z.boolean().describe("The new production value"),
  rolloutPercent,
  reason: z.string().trim().min(1).max(2000).describe("Why production must change"),
});
export type RequestChangeInput = z.input<typeof requestChangeInput>;

export const decideChangeInput = z.object({
  requestId: z.uuid(),
  decision: z.enum(["approve", "reject"]),
  comment: z.string().trim().max(2000).optional(),
});
export type DecideChangeInput = z.input<typeof decideChangeInput>;

/** Parse the rollout field of a form. An empty field means all traffic. Return NaN when the text is not valid. */
export function parseRollout(text: string): number | null {
  if (text.trim() === "") return null;
  const clean = text.trim().replace(/%$/, "").trim();
  if (!/^\d{1,3}$/.test(clean)) return Number.NaN;
  const n = Number(clean);
  return n > 100 ? Number.NaN : n;
}
