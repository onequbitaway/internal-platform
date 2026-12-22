// Seed 16 flags with a change history. Four flags have a pending production change request.
// The IDs are fixed, so a second run adds nothing.
import { inArray } from "drizzle-orm";
import type { Db } from "@/platform/db/client";
import { auditLog } from "@/platform/db/schema/audit";
import { type Environment, type FlagState, normalizeValue } from "./policy";
import { changeRequests, flags, flagValues } from "./schema";
import { ENTITY_TYPE } from "./service";

// The same users as tooling/db/seed.ts.
const USERS = {
  requester: { id: "usr_requester", name: "Riley Requester", type: "human" },
  approver: { id: "usr_approver", name: "Avery Approver", type: "human" },
  approver2: { id: "usr_approver2", name: "Blake Approver", type: "human" },
  admin: { id: "usr_admin", name: "Ari Admin", type: "human" },
  agent: { id: "usr_requester", name: "Riley Requester (MCP)", type: "agent" },
} as const;
type User = (typeof USERS)[keyof typeof USERS];

const OFF: FlagState = { enabled: false, rolloutPercent: null };
const ON: FlagState = { enabled: true, rolloutPercent: null };
const pct = (n: number): FlagState => ({ enabled: true, rolloutPercent: n });

interface SeedFlag {
  key: string;
  description: string;
  owner: string;
  values: Record<Environment, FlagState>;
  pending?: { to: FlagState; by: User; reason: string };
  rejected?: { to: FlagState; reason: string; comment: string };
}

const FLAGS: SeedFlag[] = [
  {
    key: "payments.instant-payouts",
    description: "Send merchant payouts in seconds through the card push-to-debit rail.",
    owner: "Payments",
    values: { development: ON, staging: ON, production: pct(25) },
    pending: {
      to: pct(50),
      by: USERS.requester,
      reason: "Error rate at 25% is 0.02% for 7 days. Go to 50% before the holiday peak.",
    },
  },
  {
    key: "payments.rtp-rail",
    description: "Route eligible US transfers through the RTP network.",
    owner: "Payments",
    values: { development: ON, staging: pct(50), production: OFF },
  },
  {
    key: "payouts.ach-same-day",
    description: "Offer same-day ACH for payouts before the 2 PM ET cut-off.",
    owner: "Payments",
    values: { development: ON, staging: ON, production: ON },
  },
  {
    key: "kyc.selfie-liveness-v2",
    description: "Use the v2 liveness model for the selfie check in onboarding.",
    owner: "Identity",
    values: { development: ON, staging: ON, production: ON },
  },
  {
    key: "kyc.manual-review-auto-assign",
    description: "Assign manual KYC reviews to analysts by queue load and language.",
    owner: "Risk Operations",
    values: { development: ON, staging: ON, production: OFF },
    pending: {
      to: ON,
      by: USERS.agent,
      reason: "The review backlog is 340 cases. Staging tests passed for 14 days.",
    },
  },
  {
    key: "cards.virtual-card-issuing",
    description: "Let business customers issue virtual cards from the dashboard.",
    owner: "Cards",
    values: { development: ON, staging: ON, production: ON },
  },
  {
    key: "cards.3ds-step-up",
    description: "Send a 3-D Secure challenge for high-risk card transactions.",
    owner: "Fraud",
    values: { development: ON, staging: ON, production: pct(10) },
    pending: {
      to: OFF,
      by: USERS.approver2,
      reason:
        "Checkout drop-off increased 4% in the test group. Stop the rollout and tune the score.",
    },
  },
  {
    key: "fraud.velocity-rules-v3",
    description: "Block accounts that send more than the v3 limits for transfer count and value.",
    owner: "Fraud",
    values: { development: ON, staging: ON, production: ON },
    rejected: {
      to: OFF,
      reason: "Two merchants report false positives on payroll runs.",
      comment: "Do not disable the rules. Add the merchants to the allow list.",
    },
  },
  {
    key: "lending.credit-line-increase",
    description:
      "Offer an automatic credit line increase to customers with good repayment history.",
    owner: "Lending",
    values: { development: ON, staging: OFF, production: OFF },
  },
  {
    key: "onboarding.business-accounts-v2",
    description: "Use the new onboarding flow for LLC and corporation accounts.",
    owner: "Growth",
    values: { development: ON, staging: pct(50), production: OFF },
  },
  {
    key: "ledger.double-entry-reconciler",
    description: "Run the new reconciler next to the old one and compare the ledger results.",
    owner: "Ledger",
    values: { development: ON, staging: ON, production: pct(5) },
  },
  {
    key: "notifications.sms-otp-fallback",
    description: "Send the one-time code by SMS when the push notification fails.",
    owner: "Platform",
    values: { development: ON, staging: ON, production: ON },
  },
  {
    key: "treasury.fx-multi-currency",
    description: "Hold balances in EUR and GBP and convert at the daily treasury rate.",
    owner: "Treasury",
    values: { development: ON, staging: OFF, production: OFF },
  },
  {
    key: "compliance.travel-rule-payloads",
    description: "Attach originator and beneficiary data to transfers of $3,000 and above.",
    owner: "Compliance",
    values: { development: ON, staging: ON, production: OFF },
    pending: {
      to: ON,
      by: USERS.requester,
      reason: "The partner bank needs the travel rule data from the first of the month.",
    },
  },
  {
    key: "web.dashboard-insights",
    description: "Show the cash flow insights panel on the customer dashboard.",
    owner: "Web",
    values: { development: ON, staging: ON, production: pct(50) },
  },
  {
    key: "ops.kill-switch.outbound-wires",
    description: "Stop all outbound wires. Use it only in an incident.",
    owner: "Treasury Operations",
    values: { development: OFF, staging: OFF, production: OFF },
  },
];

const DAY = 86_400_000;
const HOUR = 3_600_000;

export function seedId(kind: 1 | 2, n: number): string {
  return `f1a90000-000${kind}-4000-8000-${n.toString(16).padStart(12, "0")}`;
}

function auditRow(at: Date, actor: User, entityId: string, action: string, data: object) {
  return {
    at,
    actorType: actor.type,
    actorId: actor.id,
    actorName: actor.name,
    action,
    entityType: ENTITY_TYPE,
    entityId,
    data: { ...data, seeded: true },
  } satisfies typeof auditLog.$inferInsert;
}

export async function seed(db: Db) {
  const now = Date.now();
  await db.transaction(async (tx) => {
    const ids = FLAGS.map((_, i) => seedId(1, i + 1));
    const existing = await tx.select({ id: flags.id }).from(flags).where(inArray(flags.id, ids));
    const skip = new Set(existing.map((r) => r.id));
    let requestNo = 0;

    for (const [i, f] of FLAGS.entries()) {
      const id = seedId(1, i + 1);
      if (skip.has(id)) continue;
      const createdAt = new Date(now - (60 - i * 3) * DAY);
      const audits = [
        auditRow(createdAt, USERS.admin, id, "feature-flags.flag.created", {
          key: f.key,
          owner: f.owner,
          value: "off in all environments",
        }),
      ];
      const values: (typeof flagValues.$inferInsert)[] = [];
      const requests: (typeof changeRequests.$inferInsert)[] = [];

      for (const [n, env] of (["development", "staging"] as const).entries()) {
        const to = normalizeValue(f.values[env]);
        const at = new Date(createdAt.getTime() + (n + 1) * DAY);
        const by = n === 0 ? USERS.approver : USERS.approver2;
        if (to.enabled) {
          audits.push(
            auditRow(at, by, id, "feature-flags.flag.value_changed", {
              environment: env,
              from: OFF,
              to,
            }),
          );
        }
        values.push({
          flagId: id,
          environment: env,
          ...to,
          updatedBy: to.enabled ? by.id : USERS.admin.id,
          updatedByName: to.enabled ? by.name : USERS.admin.name,
          updatedAt: to.enabled ? at : createdAt,
        });
      }

      let prod = OFF;
      let prodAt = createdAt;
      let prodBy: User = USERS.admin;
      const addRequest = (
        from: FlagState,
        to: FlagState,
        by: User,
        reason: string,
        at: Date,
        decision?: { status: "approved" | "rejected"; by: User; comment?: string },
      ) => {
        const requestId = seedId(2, ++requestNo);
        const decidedAt = new Date(at.getTime() + 2 * HOUR);
        requests.push({
          id: requestId,
          flagId: id,
          fromEnabled: from.enabled,
          fromRolloutPercent: from.rolloutPercent,
          toEnabled: to.enabled,
          toRolloutPercent: to.rolloutPercent,
          reason,
          status: decision?.status ?? "pending",
          requestedBy: by.id,
          requestedByName: by.name,
          requestedByType: by.type,
          createdAt: at,
          decidedBy: decision?.by.id ?? null,
          decidedByName: decision?.by.name ?? null,
          decisionComment: decision?.comment ?? null,
          decidedAt: decision ? decidedAt : null,
        });
        const base = { requestId, environment: "production" };
        audits.push(
          auditRow(at, by, id, "feature-flags.change_request.created", {
            ...base,
            from,
            to,
            reason,
          }),
        );
        if (decision) {
          audits.push(
            auditRow(
              decidedAt,
              decision.by,
              id,
              `feature-flags.change_request.${decision.status}`,
              {
                ...base,
                decision: decision.status === "approved" ? "approve" : "reject",
                comment: decision.comment,
                requestedBy: by.name,
                ...(decision.status === "approved" ? { from, to } : {}),
              },
            ),
          );
        }
        return decidedAt;
      };

      const target = normalizeValue(f.values.production);
      if (target.enabled) {
        prodAt = addRequest(
          OFF,
          target,
          USERS.requester,
          "Staging results are good. Start the production rollout.",
          new Date(createdAt.getTime() + 5 * DAY),
          {
            status: "approved",
            by: USERS.approver,
            comment: "Monitor the dashboards for 24 hours.",
          },
        );
        prod = target;
        prodBy = USERS.approver;
      }
      if (f.rejected) {
        addRequest(
          prod,
          f.rejected.to,
          USERS.requester,
          f.rejected.reason,
          new Date(now - 6 * DAY),
          {
            status: "rejected",
            by: USERS.admin,
            comment: f.rejected.comment,
          },
        );
      }
      if (f.pending) {
        addRequest(
          prod,
          f.pending.to,
          f.pending.by,
          f.pending.reason,
          new Date(now - (i + 2) * HOUR),
        );
      }
      values.push({
        flagId: id,
        environment: "production",
        ...prod,
        updatedBy: prodBy.id,
        updatedByName: prodBy.name,
        updatedAt: prodAt,
      });

      await tx.insert(flags).values({
        id,
        key: f.key,
        description: f.description,
        owner: f.owner,
        createdBy: USERS.admin.id,
        createdByName: USERS.admin.name,
        createdAt,
      });
      await tx.insert(flagValues).values(values);
      if (requests.length) await tx.insert(changeRequests).values(requests);
      await tx.insert(auditLog).values(audits);
    }
  });
}
