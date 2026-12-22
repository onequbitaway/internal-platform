// Seed about 50 refund requests in different states. The IDs are fixed, so a second run adds nothing.
import { inArray } from "drizzle-orm";
import { approvals } from "@/platform/approvals";
import type { Db } from "@/platform/db/client";
import { auditLog } from "@/platform/db/schema/audit";
import { refundPolicy } from "./policy";
import { refundDecisions, refundRequests } from "./schema";
import { ENTITY_TYPE } from "./service";

// The same users as tooling/db/seed.ts.
const USERS = {
  requester: { id: "usr_requester", name: "Riley Requester" },
  approver: { id: "usr_approver", name: "Avery Approver" },
  approver2: { id: "usr_approver2", name: "Blake Approver" },
  admin: { id: "usr_admin", name: "Ari Admin" },
} as const;

const CUSTOMERS = [
  "Acme Corp",
  "Globex",
  "Initech",
  "Umbrella Ltd",
  "Hooli",
  "Stark Industries",
  "Wayne Enterprises",
  "Soylent",
  "Vandelay Imports",
  "Pied Piper",
];
const REASONS = [
  "Duplicate charge",
  "Service outage credit",
  "Card payment disputed by the customer",
  "Cancelled within the trial period",
  "Wrong plan billed",
  "Fee charged in error",
];
const AMOUNTS = [
  4_500, 12_000, 25_000, 49_999, 75_000, 120_000, 260_000, 499_999, 500_000, 750_000, 1_250_000,
  2_000_000,
];

const DAY = 86_400_000;
const COUNT = 50;

export function seedId(n: number): string {
  return `5eed0000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;
}

export async function seed(db: Db) {
  const now = Date.now();
  await db.transaction(async (tx) => {
    const existing = await tx
      .select({ id: refundRequests.id })
      .from(refundRequests)
      .where(
        inArray(
          refundRequests.id,
          Array.from({ length: COUNT }, (_, i) => seedId(i + 1)),
        ),
      );
    const skip = new Set(existing.map((r) => r.id));

    for (let i = 0; i < COUNT; i++) {
      const id = seedId(i + 1);
      if (skip.has(id)) continue;
      const customer = CUSTOMERS[i % CUSTOMERS.length] ?? "Customer";
      const amountCents = AMOUNTS[(i * 7) % AMOUNTS.length] ?? 10_000;
      const maker = i % 5 === 0 ? USERS.approver : i % 7 === 0 ? USERS.admin : USERS.requester;
      const checkers = [USERS.approver, USERS.approver2, USERS.admin].filter(
        (u) => u.id !== maker.id,
      );
      const createdAt = new Date(now - ((i * 37) % 45) * DAY - (i % 24) * 3_600_000);
      const required = approvals.requiredApprovals(refundPolicy, amountCents);

      // Steps: 0 = no decision, 1 = one approval, 2 = two approvals, 3 = one rejection.
      const plan = i < 22 ? (i % 4 === 1 && required === 2 ? 1 : 0) : [1, 2, 3, 1, 2][i % 5];
      const steps: ("approve" | "reject")[] =
        plan === 3
          ? ["reject"]
          : plan === 2
            ? ["approve", "approve"]
            : plan === 1
              ? ["approve"]
              : [];

      let status: "pending" | "approved" | "rejected" = "pending";
      const decisions: { approverId: string; decision: "approve" | "reject"; at: Date }[] = [];
      const decisionRows: (typeof refundDecisions.$inferInsert)[] = [];
      const auditRows: (typeof auditLog.$inferInsert)[] = [
        {
          at: createdAt,
          actorType: "human",
          actorId: maker.id,
          actorName: maker.name,
          action: "refunds.request.created",
          entityType: ENTITY_TYPE,
          entityId: id,
          data: { amountCents, requiredApprovals: required, seeded: true },
        },
      ];
      for (const [n, decision] of steps.entries()) {
        if (status !== "pending") break;
        const checker = checkers[n] ?? USERS.admin;
        const at = new Date(createdAt.getTime() + (n + 1) * 3_600_000);
        const result = approvals.decide(
          refundPolicy,
          { requesterId: maker.id, amountCents, status, decisions },
          { type: "human", id: checker.id, name: checker.name, roles: ["approver"] },
          decision,
        );
        decisions.push({ ...result.decision, at });
        decisionRows.push({
          refundId: id,
          approverId: checker.id,
          approverName: checker.name,
          decision,
          at,
        });
        auditRows.push({
          at,
          actorType: "human",
          actorId: checker.id,
          actorName: checker.name,
          action:
            result.status === "pending"
              ? "refunds.request.approval_recorded"
              : `refunds.request.${result.status}`,
          entityType: ENTITY_TYPE,
          entityId: id,
          data: { decision, from: status, to: result.status, seeded: true },
        });
        status = result.status as typeof status;
      }

      await tx.insert(refundRequests).values({
        id,
        customerName: customer,
        customerEmail: `billing@${customer.toLowerCase().replaceAll(/[^a-z]/g, "")}.example`,
        paymentReference: `pay_${(100_000 + i * 7919).toString(36)}`,
        amountCents,
        reason: REASONS[i % REASONS.length] ?? "Other",
        status,
        requiredApprovals: required,
        requestedBy: maker.id,
        requestedByName: maker.name,
        requestedByType: "human",
        createdAt,
        decidedAt: status === "pending" ? null : (decisions.at(-1)?.at ?? null),
      });
      if (decisionRows.length) await tx.insert(refundDecisions).values(decisionRows);
      await tx.insert(auditLog).values(auditRows);
    }
  });
}
