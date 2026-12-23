import { and, asc, desc, eq, getTableColumns, sql } from "drizzle-orm";
import { listAuditEntries } from "@/platform/audit";
import type { Actor } from "@/platform/auth/actor";
import { getDb } from "@/platform/db/client";
import { can, requirePermission } from "@/platform/rbac";
import { permissions } from "./permissions";
import { normalizeEmail } from "./policy";
import { cardDecisions, cardRequests } from "./schema";
import { actorEmail, ENTITY_TYPE } from "./service";

// Write the table names in full. Drizzle drops the table name from a column in a select field.
const approvalCount = sql<number>`(select count(*) from "ramp_approvals_decisions" d where d."request_id" = "ramp_approvals_requests"."id" and d."decision" = 'approve')::int`;

export async function listCardRequests(actor: Actor) {
  requirePermission(actor, permissions.read);
  return getDb()
    .select({ ...getTableColumns(cardRequests), approvalCount })
    .from(cardRequests)
    .orderBy(desc(cardRequests.createdAt))
    .limit(500);
}

export async function listPendingCardRequests(actor: Actor, limit = 50) {
  requirePermission(actor, permissions.read);
  return getDb()
    .select({ ...getTableColumns(cardRequests), approvalCount })
    .from(cardRequests)
    .where(eq(cardRequests.status, "pending"))
    .orderBy(asc(cardRequests.createdAt))
    .limit(limit);
}

export async function getCardRequest(actor: Actor, id: string) {
  requirePermission(actor, permissions.read);
  const db = getDb();
  const [request] = await db.select().from(cardRequests).where(eq(cardRequests.id, id));
  if (!request) return null;
  const [decisions, audit] = await Promise.all([
    db
      .select()
      .from(cardDecisions)
      .where(eq(cardDecisions.requestId, id))
      .orderBy(asc(cardDecisions.at)),
    listAuditEntries({ entityType: ENTITY_TYPE, entityId: id }, db),
  ]);
  return { request, decisions, audit };
}

/** The number of pending requests that this actor can decide. */
export async function countWaitingCardRequests(actor: Actor): Promise<number> {
  requirePermission(actor, permissions.read);
  if (!can(actor, permissions.approve)) return 0;
  const email = normalizeEmail((await actorEmail(actor)) ?? "");
  const [row] = await getDb()
    .select({ n: sql<number>`count(*)::int` })
    .from(cardRequests)
    .where(
      and(
        eq(cardRequests.status, "pending"),
        sql`lower("ramp_approvals_requests"."requester_email") <> ${email}`,
        sql`not exists (select 1 from "ramp_approvals_decisions" d where d."request_id" = "ramp_approvals_requests"."id" and (d."approver_id" = ${actor.id} or lower(d."approver_email") = ${email}))`,
      ),
    );
  return row?.n ?? 0;
}
