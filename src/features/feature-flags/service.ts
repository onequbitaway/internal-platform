import { and, eq } from "drizzle-orm";
import { approvals } from "@/platform/approvals";
import { withAudit } from "@/platform/audit";
import type { Actor } from "@/platform/auth/actor";
import type { Tx } from "@/platform/db/client";
import { NotFoundError, RuleViolationError } from "@/platform/errors";
import { requirePermission } from "@/platform/rbac";
import { permissions } from "./permissions";
import {
  assertChanged,
  type CreateFlagInput,
  createFlagInput,
  type DecideChangeInput,
  decideChangeInput,
  ENVIRONMENTS,
  flagChangePolicy,
  normalizeValue,
  type RequestChangeInput,
  requestChangeInput,
  type SetValueInput,
  setValueInput,
} from "./policy";
import { changeRequests, flags, flagValues } from "./schema";

/** All audit rows of this feature use the flag as the entity. The detail page shows them as one history. */
export const ENTITY_TYPE = "feature-flags.flag";

async function lockFlag(tx: Tx, key: string) {
  const [flag] = await tx.select().from(flags).where(eq(flags.key, key)).for("update");
  if (!flag) throw new NotFoundError(`Flag ${key} not found`);
  return flag;
}

async function currentValue(tx: Tx, flagId: string, environment: (typeof ENVIRONMENTS)[number]) {
  const [value] = await tx
    .select()
    .from(flagValues)
    .where(and(eq(flagValues.flagId, flagId), eq(flagValues.environment, environment)));
  if (!value) throw new NotFoundError(`Flag ${flagId} has no ${environment} value`);
  return value;
}

/** Make a flag. It starts as off in all environments. */
export async function createFlag(actor: Actor, input: CreateFlagInput) {
  requirePermission(actor, permissions.create);
  const data = createFlagInput.parse(input);
  return withAudit(actor, async (tx, audit) => {
    const [existing] = await tx.select({ id: flags.id }).from(flags).where(eq(flags.key, data.key));
    if (existing) throw new RuleViolationError(`The key ${data.key} is already in use`);
    const [flag] = await tx
      .insert(flags)
      .values({ ...data, createdBy: actor.id, createdByName: actor.name })
      .returning();
    if (!flag) throw new Error("Insert returned no row");
    await tx.insert(flagValues).values(
      ENVIRONMENTS.map((environment) => ({
        flagId: flag.id,
        environment,
        enabled: false,
        updatedBy: actor.id,
        updatedByName: actor.name,
      })),
    );
    await audit({
      action: "feature-flags.flag.created",
      entityType: ENTITY_TYPE,
      entityId: flag.id,
      data: { ...data, value: "off in all environments" },
    });
    return flag;
  });
}

/** Change a development or staging value. The change applies at once. */
export async function setFlagValue(actor: Actor, input: SetValueInput) {
  requirePermission(actor, permissions.update);
  const data = setValueInput.parse(input);
  const next = normalizeValue(data);
  return withAudit(actor, async (tx, audit) => {
    const flag = await lockFlag(tx, data.flagKey);
    const current = await currentValue(tx, flag.id, data.environment);
    assertChanged(current, next);
    const [updated] = await tx
      .update(flagValues)
      .set({ ...next, updatedBy: actor.id, updatedByName: actor.name, updatedAt: new Date() })
      .where(and(eq(flagValues.flagId, flag.id), eq(flagValues.environment, data.environment)))
      .returning();
    await audit({
      action: "feature-flags.flag.value_changed",
      entityType: ENTITY_TYPE,
      entityId: flag.id,
      data: {
        environment: data.environment,
        from: { enabled: current.enabled, rolloutPercent: current.rolloutPercent },
        to: next,
      },
    });
    return updated;
  });
}

/** Request a production change. The value does not change until a different person approves it. */
export async function requestProductionChange(actor: Actor, input: RequestChangeInput) {
  requirePermission(actor, permissions.requestChange);
  const data = requestChangeInput.parse(input);
  const next = normalizeValue(data);
  return withAudit(actor, async (tx, audit) => {
    const flag = await lockFlag(tx, data.flagKey);
    const [pending] = await tx
      .select({ id: changeRequests.id })
      .from(changeRequests)
      .where(and(eq(changeRequests.flagId, flag.id), eq(changeRequests.status, "pending")));
    if (pending) {
      throw new RuleViolationError(
        `Flag ${flag.key} has a pending production change request. Decide it first.`,
      );
    }
    const current = await currentValue(tx, flag.id, "production");
    assertChanged(current, next);
    const [row] = await tx
      .insert(changeRequests)
      .values({
        flagId: flag.id,
        fromEnabled: current.enabled,
        fromRolloutPercent: current.rolloutPercent,
        toEnabled: next.enabled,
        toRolloutPercent: next.rolloutPercent,
        reason: data.reason,
        requestedBy: actor.id,
        requestedByName: actor.name,
        requestedByType: actor.type,
      })
      .returning();
    if (!row) throw new Error("Insert returned no row");
    await audit({
      action: "feature-flags.change_request.created",
      entityType: ENTITY_TYPE,
      entityId: flag.id,
      data: {
        requestId: row.id,
        environment: "production",
        from: { enabled: current.enabled, rolloutPercent: current.rolloutPercent },
        to: next,
        reason: data.reason,
      },
    });
    return { ...row, flagKey: flag.key };
  });
}

/** Approve or reject a production change. On approval the value changes in the same transaction as the audit row. */
export async function decideChangeRequest(actor: Actor, input: DecideChangeInput) {
  const data = decideChangeInput.parse(input);
  requirePermission(actor, data.decision === "approve" ? permissions.approve : permissions.reject);
  return withAudit(actor, async (tx, audit) => {
    const [request] = await tx
      .select()
      .from(changeRequests)
      .where(eq(changeRequests.id, data.requestId))
      .for("update");
    if (!request) throw new NotFoundError(`Change request ${data.requestId} not found`);

    const result = approvals.decide(
      flagChangePolicy,
      {
        requesterId: request.requestedBy,
        amountCents: 0,
        status: request.status,
        decisions: [],
      },
      actor,
      data.decision,
      data.comment || undefined,
    );

    const to = { enabled: request.toEnabled, rolloutPercent: request.toRolloutPercent };
    let from: { enabled: boolean; rolloutPercent: number | null } | undefined;
    if (result.status === "approved") {
      const current = await currentValue(tx, request.flagId, "production");
      from = { enabled: current.enabled, rolloutPercent: current.rolloutPercent };
      await tx
        .update(flagValues)
        .set({
          ...to,
          updatedBy: actor.id,
          updatedByName: actor.name,
          updatedAt: result.decision.at,
        })
        .where(
          and(eq(flagValues.flagId, request.flagId), eq(flagValues.environment, "production")),
        );
    }

    const [updated] = await tx
      .update(changeRequests)
      .set({
        status: result.status,
        decidedBy: actor.id,
        decidedByName: actor.name,
        decisionComment: result.decision.comment ?? null,
        decidedAt: result.decision.at,
      })
      .where(eq(changeRequests.id, request.id))
      .returning();

    await audit({
      action: `feature-flags.change_request.${result.status}`,
      entityType: ENTITY_TYPE,
      entityId: request.flagId,
      data: {
        requestId: request.id,
        environment: "production",
        decision: result.decision.decision,
        comment: result.decision.comment,
        requestedBy: request.requestedByName,
        ...(from ? { from, to } : {}),
      },
    });
    return updated;
  });
}
