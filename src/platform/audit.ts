import { and, desc, eq } from "drizzle-orm";
import type { Actor } from "@/platform/auth/actor";
import { type Db, type DbOrTx, getDb, type Tx } from "@/platform/db/client";
import { auditLog } from "@/platform/db/schema/audit";

export interface AuditEntry {
  /** Format: "<feature>.<entity>.<verb>", for example "refunds.request.approved". */
  action: string;
  entityType: string;
  entityId: string;
  data?: Record<string, unknown>;
}

export type RecordAudit = (entry: AuditEntry) => Promise<void>;

export class MissingAuditError extends Error {}

/**
 * Run a change and its audit rows in one transaction.
 * The callback must call `audit()` one or more times. If it does not, the transaction rolls back.
 */
export function createWithAudit(db: Pick<Db, "transaction">) {
  return async function withAudit<T>(
    actor: Actor,
    fn: (tx: Tx, audit: RecordAudit) => Promise<T>,
  ): Promise<T> {
    return db.transaction(async (tx) => {
      let count = 0;
      const audit: RecordAudit = async (entry) => {
        count++;
        await tx.insert(auditLog).values({
          actorType: actor.type,
          actorId: actor.id,
          actorName: actor.name,
          ...entry,
        });
      };
      const result = await fn(tx, audit);
      if (count === 0) throw new MissingAuditError("withAudit: the change wrote no audit row");
      return result;
    });
  };
}

export function withAudit<T>(actor: Actor, fn: (tx: Tx, audit: RecordAudit) => Promise<T>) {
  return createWithAudit(getDb())(actor, fn);
}

export async function listAuditEntries(
  filter: { entityType?: string; entityId?: string; limit?: number } = {},
  db: DbOrTx = getDb(),
) {
  const where = [];
  if (filter.entityType) where.push(eq(auditLog.entityType, filter.entityType));
  if (filter.entityId) where.push(eq(auditLog.entityId, filter.entityId));
  return db
    .select()
    .from(auditLog)
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(auditLog.at))
    .limit(filter.limit ?? 200);
}

export type AuditRecord = typeof auditLog.$inferSelect;
