import { and, asc, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { listAuditEntries } from "@/platform/audit";
import type { Actor } from "@/platform/auth/actor";
import { getDb } from "@/platform/db/client";
import { can, requirePermission } from "@/platform/rbac";
import { permissions } from "./permissions";
import { type Environment, type FlagState, normalizeValue } from "./policy";
import { changeRequests, flags, flagValues } from "./schema";
import { ENTITY_TYPE } from "./service";

export type FlagValues = Record<Environment, FlagState>;

const OFF: FlagState = { enabled: false, rolloutPercent: null };

export async function listFlags(actor: Actor, filter: { search?: string; limit?: number } = {}) {
  requirePermission(actor, permissions.read);
  const db = getDb();
  const [rows, values, pending] = await Promise.all([
    db.select().from(flags).orderBy(asc(flags.key)),
    db.select().from(flagValues),
    db
      .select({ id: changeRequests.id, flagId: changeRequests.flagId })
      .from(changeRequests)
      .where(eq(changeRequests.status, "pending")),
  ]);
  const search = filter.search?.trim().toLowerCase();
  return rows
    .filter(
      (f) =>
        !search || [f.key, f.description, f.owner].some((s) => s.toLowerCase().includes(search)),
    )
    .slice(0, filter.limit ?? 500)
    .map((f) => {
      const v: FlagValues = { development: OFF, staging: OFF, production: OFF };
      for (const row of values) if (row.flagId === f.id) v[row.environment] = normalizeValue(row);
      return {
        ...f,
        values: v,
        pendingRequestId: pending.find((p) => p.flagId === f.id)?.id ?? null,
      };
    });
}

export async function getFlag(actor: Actor, key: string) {
  requirePermission(actor, permissions.read);
  const db = getDb();
  const [flag] = await db.select().from(flags).where(eq(flags.key, key));
  if (!flag) return null;
  const [values, requests, audit] = await Promise.all([
    db
      .select()
      .from(flagValues)
      .where(inArray(flagValues.flagId, [flag.id])),
    db
      .select()
      .from(changeRequests)
      .where(eq(changeRequests.flagId, flag.id))
      .orderBy(desc(changeRequests.createdAt)),
    listAuditEntries({ entityType: ENTITY_TYPE, entityId: flag.id }, db),
  ]);
  return { flag, values, requests, audit };
}

/** The number of pending production changes that this actor can decide. */
export async function countWaitingChanges(actor: Actor): Promise<number> {
  requirePermission(actor, permissions.read);
  if (!can(actor, permissions.approve)) return 0;
  const [row] = await getDb()
    .select({ n: sql<number>`count(*)::int` })
    .from(changeRequests)
    .where(and(eq(changeRequests.status, "pending"), ne(changeRequests.requestedBy, actor.id)));
  return row?.n ?? 0;
}
