import { and, asc, desc, eq, getTableColumns, inArray, sql } from "drizzle-orm";
import { listAuditEntries } from "@/platform/audit";
import type { Actor } from "@/platform/auth/actor";
import { getDb } from "@/platform/db/client";
import { can, requirePermission } from "@/platform/rbac";
import { permissions } from "./permissions";
import type { RiskLevel } from "./policy";
import { kycCases, kycDecisions, kycNotes } from "./schema";
import { ENTITY_TYPE } from "./service";

// Write the table names in full. Drizzle drops the table name from a column in a select field.
const approvalCount = sql<number>`(select count(*) from "kyc_decisions" d where d."case_id" = "kyc_cases"."id" and d."decision" = 'approve')::int`;

export async function listCases(actor: Actor) {
  requirePermission(actor, permissions.read);
  return getDb()
    .select({ ...getTableColumns(kycCases), approvalCount })
    .from(kycCases)
    .orderBy(desc(kycCases.createdAt))
    .limit(500);
}

/** Open cases are pending or wait for information. Oldest first. */
export async function listOpenCases(
  actor: Actor,
  filter: { limit?: number; riskLevel?: RiskLevel } = {},
) {
  requirePermission(actor, permissions.read);
  return getDb()
    .select({ ...getTableColumns(kycCases), approvalCount })
    .from(kycCases)
    .where(
      and(
        inArray(kycCases.status, ["pending", "info_requested"]),
        filter.riskLevel ? eq(kycCases.riskLevel, filter.riskLevel) : undefined,
      ),
    )
    .orderBy(asc(kycCases.createdAt))
    .limit(filter.limit ?? 50);
}

export async function getCase(actor: Actor, id: string) {
  requirePermission(actor, permissions.read);
  const db = getDb();
  const [kycCase] = await db.select().from(kycCases).where(eq(kycCases.id, id));
  if (!kycCase) return null;
  const [decisions, notes, audit] = await Promise.all([
    db.select().from(kycDecisions).where(eq(kycDecisions.caseId, id)).orderBy(asc(kycDecisions.at)),
    db.select().from(kycNotes).where(eq(kycNotes.caseId, id)).orderBy(asc(kycNotes.at)),
    listAuditEntries({ entityType: ENTITY_TYPE, entityId: id }, db),
  ]);
  return { kycCase, decisions, notes, audit };
}

/** The number of pending cases that this actor can decide. */
export async function countWaitingCases(actor: Actor): Promise<number> {
  requirePermission(actor, permissions.read);
  if (!can(actor, permissions.approve)) return 0;
  const [row] = await getDb()
    .select({ n: sql<number>`count(*)::int` })
    .from(kycCases)
    .where(
      and(
        eq(kycCases.status, "pending"),
        sql`"kyc_cases"."requested_by" <> ${actor.id}`,
        sql`not exists (select 1 from "kyc_decisions" d where d."case_id" = "kyc_cases"."id" and d."approver_id" = ${actor.id})`,
      ),
    );
  return row?.n ?? 0;
}
