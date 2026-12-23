import { and, asc, desc, eq, getTableColumns, sql } from "drizzle-orm";
import { listAuditEntries } from "@/platform/audit";
import type { Actor } from "@/platform/auth/actor";
import { getDb } from "@/platform/db/client";
import { can, requirePermission } from "@/platform/rbac";
import { permissions } from "./permissions";
import { refundDecisions, refundRequests } from "./schema";
import { ENTITY_TYPE } from "./service";

// Write the table names in full. Drizzle drops the table name from a column in a select field.
const approvalCount = sql<number>`(select count(*) from "refunds_decisions" d where d."refund_id" = "refunds_requests"."id" and d."decision" = 'approve')::int`;

export async function listRefunds(actor: Actor, filter: { status?: "pending" } = {}) {
  requirePermission(actor, permissions.read);
  return getDb()
    .select({ ...getTableColumns(refundRequests), approvalCount })
    .from(refundRequests)
    .where(filter.status ? eq(refundRequests.status, filter.status) : undefined)
    .orderBy(desc(refundRequests.createdAt))
    .limit(500);
}

export async function listPendingRefunds(actor: Actor, limit = 50) {
  requirePermission(actor, permissions.read);
  return getDb()
    .select()
    .from(refundRequests)
    .where(eq(refundRequests.status, "pending"))
    .orderBy(asc(refundRequests.createdAt))
    .limit(limit);
}

export async function getRefund(actor: Actor, id: string) {
  requirePermission(actor, permissions.read);
  const db = getDb();
  const [refund] = await db.select().from(refundRequests).where(eq(refundRequests.id, id));
  if (!refund) return null;
  const [decisions, audit] = await Promise.all([
    db
      .select()
      .from(refundDecisions)
      .where(eq(refundDecisions.refundId, id))
      .orderBy(asc(refundDecisions.at)),
    listAuditEntries({ entityType: ENTITY_TYPE, entityId: id }, db),
  ]);
  return { refund, decisions, audit };
}

/** The number of pending refunds that this actor can decide. */
export async function countWaitingRefunds(actor: Actor): Promise<number> {
  requirePermission(actor, permissions.read);
  if (!can(actor, permissions.approve)) return 0;
  const [row] = await getDb()
    .select({ n: sql<number>`count(*)::int` })
    .from(refundRequests)
    .where(
      and(
        eq(refundRequests.status, "pending"),
        sql`"refunds_requests"."requested_by" <> ${actor.id}`,
        sql`not exists (select 1 from "refunds_decisions" d where d."refund_id" = "refunds_requests"."id" and d."approver_id" = ${actor.id})`,
      ),
    );
  return row?.n ?? 0;
}
