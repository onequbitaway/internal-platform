// Seed 20 card spend requests in different states. The IDs are fixed, so a second run adds nothing.
import { inArray } from "drizzle-orm";
import { approvals } from "@/platform/approvals";
import type { Db } from "@/platform/db/client";
import { auditLog } from "@/platform/db/schema/audit";
import { cardPolicy, decisionKey, toEngineInput } from "./policy";
import { cardDecisions, cardRequests } from "./schema";
import { ENTITY_TYPE, RAMP_WEBHOOK_ACTOR } from "./service";

// The same users as tooling/db/seed.ts.
const CHECKERS = [
  { id: "usr_approver", name: "Avery Approver", email: "approver@contoso.example" },
  { id: "usr_approver2", name: "Blake Approver", email: "approver2@contoso.example" },
  { id: "usr_admin", name: "Ari Admin", email: "admin@contoso.example" },
] as const;

const REQUESTS: [title: string, amountCents: number, requester: string][] = [
  ["AWS reserved instances top-up", 1_850_000, "priya.shah@contoso.example"],
  ["Figma annual seats", 288_000, "requester@contoso.example"],
  ["Customer dinner, Chicago", 64_500, "marcus.chen@contoso.example"],
  ["Datadog log retention", 410_000, "priya.shah@contoso.example"],
  ["Conference booth, Money20/20", 1_200_000, "elena.ruiz@contoso.example"],
  ["Laptop for new hire", 249_900, "approver@contoso.example"],
  ["Team offsite catering", 175_000, "elena.ruiz@contoso.example"],
  ["LinkedIn Recruiter seat", 89_900, "jordan.lee@contoso.example"],
  ["Flight to London, client audit", 132_000, "requester@contoso.example"],
  ["Notion team plan", 24_000, "jordan.lee@contoso.example"],
  ["Pen test retainer", 950_000, "approver@contoso.example"],
  ["Swag order for hiring fair", 38_750, "marcus.chen@contoso.example"],
  ["Hotel, Austin sales kickoff", 216_000, "requester@contoso.example"],
  ["Snowflake credits", 500_000, "priya.shah@contoso.example"],
  ["Office monitors (6)", 252_000, "elena.ruiz@contoso.example"],
  ["Uber for client visits", 12_850, "marcus.chen@contoso.example"],
  ["Legal research database", 375_000, "jordan.lee@contoso.example"],
  ["Coffee subscription", 9_900, "requester@contoso.example"],
  ["Gong annual renewal", 2_640_000, "elena.ruiz@contoso.example"],
  ["Design contractor deposit", 150_000, "priya.shah@contoso.example"],
];

// Steps for each request: "" = no decision, "a" = approve, "r" = reject.
const PLANS = [
  "",
  "",
  "a",
  "",
  "a",
  "",
  "aa",
  "r",
  "",
  "a",
  "",
  "",
  "a",
  "ar",
  "",
  "a",
  "",
  "r",
  "a",
  "aa",
];

const DAY = 86_400_000;
const HOUR = 3_600_000;

export function seedId(n: number): string {
  return `5eed0000-0000-4000-8001-${n.toString(16).padStart(12, "0")}`;
}

export async function seed(db: Db) {
  const now = Date.now();
  await db.transaction(async (tx) => {
    const ids = REQUESTS.map((_, i) => seedId(i + 1));
    const existing = await tx
      .select({ id: cardRequests.id })
      .from(cardRequests)
      .where(inArray(cardRequests.id, ids));
    const skip = new Set(existing.map((r) => r.id));

    for (const [i, [title, amountCents, requesterEmail]] of REQUESTS.entries()) {
      const id = seedId(i + 1);
      if (skip.has(id)) continue;
      const rampRequestId = `req_seed${(i + 1).toString().padStart(3, "0")}`;
      const createdAt = new Date(now - ((i * 5) % 40) * DAY - ((i * 3) % 20) * HOUR - HOUR);
      const required = approvals.requiredApprovals(cardPolicy, amountCents);
      const checkers = CHECKERS.filter((c) => c.email !== requesterEmail);

      let status: "pending" | "approved" | "rejected" = "pending";
      const decisions: { approverEmail: string; decision: "approve" | "reject"; at: Date }[] = [];
      const decisionRows: (typeof cardDecisions.$inferInsert)[] = [];
      const auditRows: (typeof auditLog.$inferInsert)[] = [
        {
          at: createdAt,
          actorType: RAMP_WEBHOOK_ACTOR.type,
          actorId: RAMP_WEBHOOK_ACTOR.id,
          actorName: RAMP_WEBHOOK_ACTOR.name,
          action: "ramp-approvals.request.created",
          entityType: ENTITY_TYPE,
          entityId: id,
          data: {
            request_id: rampRequestId,
            amount_cents: amountCents,
            requiredApprovals: required,
            seeded: true,
          },
        },
      ];
      for (const [n, step] of [...(PLANS[i] ?? "")].entries()) {
        const checker = checkers[n] ?? CHECKERS[2];
        const decision = step === "r" ? "reject" : "approve";
        const at = new Date(createdAt.getTime() + (n + 1) * HOUR);
        const engine = toEngineInput(
          { requesterEmail, amountCents, status },
          decisions,
          { type: "human", id: checker.id, name: checker.name, roles: ["approver"] },
          checker.email,
        );
        const result = approvals.decide(cardPolicy, engine.subject, engine.actor, decision);
        decisions.push({ approverEmail: checker.email, decision, at });
        decisionRows.push({
          requestId: id,
          approverId: checker.id,
          approverEmail: checker.email,
          approverName: checker.name,
          decision,
          at,
        });
        const actor = { actorType: "human" as const, actorId: checker.id, actorName: checker.name };
        auditRows.push({
          ...actor,
          at,
          action:
            result.status === "pending"
              ? "ramp-approvals.request.approval_recorded"
              : `ramp-approvals.request.${result.status}`,
          entityType: ENTITY_TYPE,
          entityId: id,
          data: { decision, from: status, to: result.status, seeded: true },
        });
        status = result.status as typeof status;
        if (status !== "pending") {
          auditRows.push({
            ...actor,
            at: new Date(at.getTime() + 1000),
            action: "ramp-approvals.request.decision_sent",
            entityType: ENTITY_TYPE,
            entityId: id,
            data: {
              rampRequestId,
              decision,
              decidedBy: checker.email,
              idempotencyKey: decisionKey(id),
              seeded: true,
            },
          });
          break;
        }
      }

      const decidedAt = status === "pending" ? null : (decisions.at(-1)?.at ?? null);
      await tx.insert(cardRequests).values({
        id,
        rampRequestId,
        eventId: `evt_seed${(i + 1).toString().padStart(3, "0")}`,
        title,
        amountCents,
        currency: "USD",
        requesterEmail,
        url: `https://app.ramp.com/requests/${rampRequestId}`,
        status,
        requiredApprovals: required,
        createdAt,
        decidedAt,
        decisionSentAt: decidedAt ? new Date(decidedAt.getTime() + 1000) : null,
      });
      if (decisionRows.length) await tx.insert(cardDecisions).values(decisionRows);
      await tx.insert(auditLog).values(auditRows);
    }
  });
}
