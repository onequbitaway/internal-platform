import { eq } from "drizzle-orm";
import { approvals } from "@/platform/approvals";
import { withAudit } from "@/platform/audit";
import type { Actor } from "@/platform/auth/actor";
import { NotFoundError } from "@/platform/errors";
import { requirePermission } from "@/platform/rbac";
import { permissions } from "./permissions";
import {
  type CreateRefundInput,
  createRefundInput,
  type DecideRefundInput,
  decideRefundInput,
  refundPolicy,
} from "./policy";
import { refundDecisions, refundRequests } from "./schema";

export const ENTITY_TYPE = "refunds.request";

// The server action (human) and the MCP tool (agent) both use this function. One permission check, one audit row.
export async function createRefundRequest(actor: Actor, input: CreateRefundInput) {
  requirePermission(actor, permissions.create);
  const { internalNote, ...data } = createRefundInput.parse(input);
  const note = internalNote || null;
  const requiredApprovals = approvals.requiredApprovals(refundPolicy, data.amountCents);
  return withAudit(actor, async (tx, audit) => {
    const [row] = await tx
      .insert(refundRequests)
      .values({
        ...data,
        internalNote: note,
        requiredApprovals,
        requestedBy: actor.id,
        requestedByName: actor.name,
        requestedByType: actor.type,
      })
      .returning();
    if (!row) throw new Error("Insert returned no row");
    await audit({
      action: "refunds.request.created",
      entityType: ENTITY_TYPE,
      entityId: row.id,
      data: {
        ...data,
        ...(note ? { internalNote: note } : {}),
        requiredApprovals,
        status: row.status,
      },
    });
    return row;
  });
}

/** Approve or reject. The approvals engine applies the rules. Only humans can get these permissions. */
export async function decideRefundRequest(actor: Actor, input: DecideRefundInput) {
  const data = decideRefundInput.parse(input);
  requirePermission(actor, data.decision === "approve" ? permissions.approve : permissions.reject);
  return withAudit(actor, async (tx, audit) => {
    const [refund] = await tx
      .select()
      .from(refundRequests)
      .where(eq(refundRequests.id, data.refundId))
      .for("update");
    if (!refund) throw new NotFoundError(`Refund request ${data.refundId} not found`);
    const decisions = await tx
      .select()
      .from(refundDecisions)
      .where(eq(refundDecisions.refundId, refund.id));

    const result = approvals.decide(
      refundPolicy,
      {
        requesterId: refund.requestedBy,
        amountCents: refund.amountCents,
        status: refund.status,
        decisions: decisions.map((d) => ({
          approverId: d.approverId,
          decision: d.decision,
          at: d.at,
        })),
      },
      actor,
      data.decision,
      data.comment || undefined,
    );

    await tx.insert(refundDecisions).values({
      refundId: refund.id,
      approverId: actor.id,
      approverName: actor.name,
      decision: result.decision.decision,
      comment: result.decision.comment ?? null,
      at: result.decision.at,
    });
    const [updated] = await tx
      .update(refundRequests)
      .set({
        status: result.status,
        decidedAt: result.status === "pending" ? null : result.decision.at,
      })
      .where(eq(refundRequests.id, refund.id))
      .returning();

    await audit({
      action:
        result.status === "pending"
          ? "refunds.request.approval_recorded"
          : `refunds.request.${result.status}`,
      entityType: ENTITY_TYPE,
      entityId: refund.id,
      data: {
        decision: result.decision.decision,
        comment: result.decision.comment,
        from: refund.status,
        to: result.status,
        approvals:
          decisions.filter((d) => d.decision === "approve").length +
          (result.decision.decision === "approve" ? 1 : 0),
        requiredApprovals: refund.requiredApprovals,
      },
    });
    return updated;
  });
}
