// Seed 30 fake KYC cases in different states. The IDs are fixed, so a second run adds nothing.
import { inArray } from "drizzle-orm";
import type { ApprovalDecision } from "@/platform/approvals/types";
import type { Db } from "@/platform/db/client";
import { auditLog } from "@/platform/db/schema/audit";
import {
  type CaseStatus,
  type CheckResult,
  decideCase,
  type RiskLevel,
  requiredApprovalsFor,
} from "./policy";
import { kycCases, kycDecisions, kycNotes } from "./schema";
import { ENTITY_TYPE } from "./service";

// The same users as tooling/db/seed.ts.
const USERS = {
  requester: { id: "usr_requester", name: "Riley Requester" },
  approver: { id: "usr_approver", name: "Avery Approver" },
  approver2: { id: "usr_approver2", name: "Blake Approver" },
  admin: { id: "usr_admin", name: "Ari Admin" },
} as const;

// Fake customers only.
const CUSTOMERS: [string, "individual" | "business", string][] = [
  ["Jordan Ellis", "individual", "US"],
  ["Northwind Traders Ltd", "business", "GB"],
  ["Mara Lindqvist", "individual", "DE"],
  ["Bluefin Logistics GmbH", "business", "DE"],
  ["Camille Fontaine", "individual", "FR"],
  ["Tidewater Capital BV", "business", "NL"],
  ["Sean O'Rourke", "individual", "IE"],
  ["Lumen Robotics SL", "business", "ES"],
  ["Wei Tan", "individual", "SG"],
  ["Desert Rose Trading LLC", "business", "AE"],
  ["Beatriz Moura", "individual", "BR"],
  ["Kestrel Payments Ltd", "business", "NG"],
  ["Noah Tremblay", "individual", "CA"],
  ["Copperleaf Studios Inc", "business", "US"],
  ["Amara Okafor", "individual", "NG"],
  ["Harbor Lane Foods Ltd", "business", "IE"],
  ["Lucia Romero", "individual", "ES"],
  ["Gridline Energy BV", "business", "NL"],
  ["Priya Raman", "individual", "SG"],
  ["Silverpine Holdings Inc", "business", "CA"],
  ["Tomasz Nowak", "individual", "DE"],
  ["Orchid Bay Ventures Pte", "business", "SG"],
  ["Elena Petrova", "individual", "GB"],
  ["Redwood Analytics LLC", "business", "US"],
  ["Youssef Haddad", "individual", "AE"],
  ["Atlas Freight Ltda", "business", "BR"],
  ["Grace Mensah", "individual", "GB"],
  ["Quartz Mobile SAS", "business", "FR"],
  ["Hannah Weber", "individual", "DE"],
  ["Sundial Health Inc", "business", "US"],
];
const RISKS: RiskLevel[] = ["low", "high", "medium", "high", "low", "medium", "medium"];
const CHECK_SETS: CheckResult[][] = [
  ["pass", "pass", "pass"],
  ["pass", "review", "pass"],
  ["pass", "pass", "pending"],
  ["review", "pass", "fail"],
  ["pass", "fail", "pass"],
  ["pending", "pending", "pending"],
];
const NOTES = [
  "Utility bill is older than 3 months.",
  "Possible name match on a sanctions list. The date of birth is different.",
  "Registry extract shows a new director since the last review.",
  "Passport photo is not clear.",
];
const INFO_REQUESTS = [
  "Send a proof of address from the last 3 months.",
  "Send the register of beneficial owners.",
  "Send a clear copy of the passport photo page.",
];

const DAY = 86_400_000;
const HOUR = 3_600_000;
const COUNT = 30;

export function seedId(n: number): string {
  return `c45e0000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;
}

type Step = "approve" | "reject" | "info";
// The plan for each case. Cases 0 to 13 stay open.
function planFor(i: number, risk: RiskLevel): Step[] {
  if (i < 14) {
    if (i % 5 === 3) return ["info"];
    return risk === "high" && i % 2 === 0 ? ["approve"] : [];
  }
  return (
    (
      [
        ["approve", "approve"],
        ["reject"],
        ["approve"],
        ["approve", "approve"],
        ["reject"],
      ] as Step[][]
    )[i % 5] ?? []
  );
}

export async function seed(db: Db) {
  const now = Date.now();
  await db.transaction(async (tx) => {
    const ids = Array.from({ length: COUNT }, (_, i) => seedId(i + 1));
    const existing = await tx
      .select({ id: kycCases.id })
      .from(kycCases)
      .where(inArray(kycCases.id, ids));
    const skip = new Set(existing.map((r) => r.id));

    for (let i = 0; i < COUNT; i++) {
      const id = seedId(i + 1);
      if (skip.has(id)) continue;
      const [customerName, customerType, country] = CUSTOMERS[i % CUSTOMERS.length] ?? [
        "Customer",
        "individual",
        "US",
      ];
      const riskLevel = RISKS[i % RISKS.length] ?? "low";
      const [checkIdDocument, checkSanctions, checkAddress] =
        CHECK_SETS[i % CHECK_SETS.length] ?? [];
      const maker = i % 4 === 0 ? USERS.approver : USERS.requester;
      const checkers = [USERS.approver, USERS.approver2, USERS.admin].filter(
        (u) => u.id !== maker.id,
      );
      const createdAt = new Date(now - ((i * 29) % 40) * DAY - (i % 20) * HOUR);
      const required = requiredApprovalsFor(riskLevel);

      let status: CaseStatus = "pending";
      const decisions: ApprovalDecision[] = [];
      const decisionRows: (typeof kycDecisions.$inferInsert)[] = [];
      const noteRows: (typeof kycNotes.$inferInsert)[] = [];
      const auditRows: (typeof auditLog.$inferInsert)[] = [];
      const audit = (at: Date, who: { id: string; name: string }, action: string, data: object) =>
        auditRows.push({
          at,
          actorType: "human",
          actorId: who.id,
          actorName: who.name,
          action,
          entityType: ENTITY_TYPE,
          entityId: id,
          data: { ...data, seeded: true },
        });

      audit(createdAt, maker, "kyc.case.created", { riskLevel, requiredApprovals: required });
      if (i % 3 === 1) {
        const at = new Date(createdAt.getTime() + HOUR / 2);
        const body = NOTES[i % NOTES.length] ?? "";
        noteRows.push({
          caseId: id,
          kind: "note",
          body,
          authorId: maker.id,
          authorName: maker.name,
          authorType: "human",
          at,
        });
        audit(at, maker, "kyc.case.note_added", { body });
      }

      for (const [n, step] of planFor(i, riskLevel).entries()) {
        if (status !== "pending") break;
        const checker = checkers[n] ?? USERS.admin;
        const at = new Date(createdAt.getTime() + (n + 1) * HOUR);
        if (step === "info") {
          const body = INFO_REQUESTS[i % INFO_REQUESTS.length] ?? "";
          noteRows.push({
            caseId: id,
            kind: "info_request",
            body,
            authorId: checker.id,
            authorName: checker.name,
            authorType: "human",
            at,
          });
          audit(at, checker, "kyc.case.info_requested", {
            comment: body,
            from: status,
            to: "info_requested",
          });
          status = "info_requested";
          continue;
        }
        const actor = {
          type: "human" as const,
          id: checker.id,
          name: checker.name,
          roles: ["approver" as const],
        };
        const result = decideCase(
          { requesterId: maker.id, riskLevel, status, decisions },
          actor,
          step,
        );
        decisions.push({ ...result.decision, at });
        decisionRows.push({
          caseId: id,
          approverId: checker.id,
          approverName: checker.name,
          decision: step,
          at,
        });
        const to = result.status as CaseStatus;
        audit(at, checker, to === "pending" ? "kyc.case.approval_recorded" : `kyc.case.${to}`, {
          decision: step,
          from: status,
          to,
        });
        status = to;
      }

      await tx.insert(kycCases).values({
        id,
        customerName,
        customerType,
        country,
        riskLevel,
        checkIdDocument: checkIdDocument ?? "pending",
        checkSanctions: checkSanctions ?? "pending",
        checkAddress: checkAddress ?? "pending",
        status,
        requiredApprovals: required,
        requestedBy: maker.id,
        requestedByName: maker.name,
        requestedByType: "human",
        createdAt,
        decidedAt:
          status === "approved" || status === "rejected" ? (decisions.at(-1)?.at ?? null) : null,
      });
      if (decisionRows.length) await tx.insert(kycDecisions).values(decisionRows);
      if (noteRows.length) await tx.insert(kycNotes).values(noteRows);
      await tx.insert(auditLog).values(auditRows);
    }
  });
}
