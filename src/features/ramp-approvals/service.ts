import { eq } from "drizzle-orm";
import {
  type ExternalApprovalRequest,
  parseExternalApprovalRequest,
  rampIntegration,
  sendApprovalDecisionStep,
} from "@/integrations/ramp";
import { approvals } from "@/platform/approvals";
import { type RecordAudit, withAudit } from "@/platform/audit";
import type { Actor } from "@/platform/auth/actor";
import { type DbOrTx, getDb, type Tx } from "@/platform/db/client";
import { user } from "@/platform/db/schema/auth";
import { NotFoundError, RuleViolationError } from "@/platform/errors";
import type { WebhookEvent } from "@/platform/integrations/types";
import { runStep } from "@/platform/integrations/types";
import { requirePermission } from "@/platform/rbac";
import { permissions } from "./permissions";
import {
  cardPolicy,
  type DecideCardInput,
  decideCardInput,
  decisionKey,
  toEngineInput,
} from "./policy";
import { type CardRequest, cardDecisions, cardRequests } from "./schema";

export const ENTITY_TYPE = "ramp-approvals.request";

/** The actor for Ramp webhook events. It can create items. It can not approve, because it is not human. */
export const RAMP_WEBHOOK_ACTOR: Actor = {
  type: "system",
  id: "ramp-webhook",
  name: "Ramp webhook",
  roles: ["admin"],
};

class DuplicateRequest extends Error {}

/** Make one review item for a Ramp request. Return null when an item for the Ramp request ID exists. */
export async function createCardRequest(
  actor: Actor,
  input: ExternalApprovalRequest,
  eventId: string,
): Promise<CardRequest | null> {
  requirePermission(actor, permissions.create);
  const data = parseExternalApprovalRequest(input);
  const requiredApprovals = approvals.requiredApprovals(cardPolicy, data.amount_cents);
  try {
    return await withAudit(actor, async (tx, audit) => {
      const [row] = await tx
        .insert(cardRequests)
        .values({
          rampRequestId: data.request_id,
          eventId,
          title: data.title,
          amountCents: data.amount_cents,
          currency: data.currency.toUpperCase(),
          requesterEmail: data.requester_email,
          url: data.url ?? null,
          requiredApprovals,
        })
        .onConflictDoNothing({ target: cardRequests.rampRequestId })
        .returning();
      // A different event for the same Ramp request. Roll back and make no item.
      if (!row) throw new DuplicateRequest();
      await audit({
        action: "ramp-approvals.request.created",
        entityType: ENTITY_TYPE,
        entityId: row.id,
        data: { ...data, eventId, requiredApprovals, status: row.status },
      });
      return row;
    });
  } catch (e) {
    if (e instanceof DuplicateRequest) return null;
    throw e;
  }
}

/** The webhook subscription calls this function for each new event. */
export async function handleApprovalRequested(event: WebhookEvent): Promise<void> {
  await createCardRequest(
    RAMP_WEBHOOK_ACTOR,
    parseExternalApprovalRequest(event.payload),
    event.id,
  );
}

export async function actorEmail(actor: Actor, db: DbOrTx = getDb()): Promise<string | null> {
  if (actor.type !== "human") return null;
  const [row] = await db.select({ email: user.email }).from(user).where(eq(user.id, actor.id));
  return row?.email ?? null;
}

/** Approve or reject. The approvals engine applies the rules. A final decision goes back to Ramp. */
export async function decideCardRequest(actor: Actor, input: DecideCardInput) {
  const data = decideCardInput.parse(input);
  requirePermission(actor, data.decision === "approve" ? permissions.approve : permissions.reject);
  const updated = await withAudit(actor, async (tx, audit) => {
    const email = await actorEmail(actor, tx);
    if (!email) throw new RuleViolationError("The approver has no email address");
    const [request] = await tx
      .select()
      .from(cardRequests)
      .where(eq(cardRequests.id, data.requestId))
      .for("update");
    if (!request) throw new NotFoundError(`Card request ${data.requestId} not found`);
    const decisions = await tx
      .select()
      .from(cardDecisions)
      .where(eq(cardDecisions.requestId, request.id));

    // The engine compares emails. This check also stops a second vote after an email change.
    if (decisions.some((d) => d.approverId === actor.id)) {
      throw new RuleViolationError("You already decided this request");
    }
    const engine = toEngineInput(request, decisions, actor, email);
    const result = approvals.decide(
      cardPolicy,
      engine.subject,
      engine.actor,
      data.decision,
      data.comment || undefined,
    );

    await tx.insert(cardDecisions).values({
      requestId: request.id,
      approverId: actor.id,
      approverEmail: email,
      approverName: actor.name,
      decision: result.decision.decision,
      comment: result.decision.comment ?? null,
      at: result.decision.at,
    });
    const [row] = await tx
      .update(cardRequests)
      .set({
        status: result.status,
        decidedAt: result.status === "pending" ? null : result.decision.at,
      })
      .where(eq(cardRequests.id, request.id))
      .returning();
    if (!row) throw new Error("Update returned no row");

    await audit({
      action:
        result.status === "pending"
          ? "ramp-approvals.request.approval_recorded"
          : `ramp-approvals.request.${result.status}`,
      entityType: ENTITY_TYPE,
      entityId: request.id,
      data: {
        decision: result.decision.decision,
        comment: result.decision.comment,
        from: request.status,
        to: result.status,
        approvals:
          decisions.filter((d) => d.decision === "approve").length +
          (result.decision.decision === "approve" ? 1 : 0),
        requiredApprovals: request.requiredApprovals,
      },
    });
    if (row.status === "approved" || row.status === "rejected") {
      return sendDecisionToRamp(tx, audit, row, email, result.decision.comment);
    }
    return row;
  });
  return updated;
}

/**
 * Send the final decision to Ramp in the decision transaction, then record the time and an audit row.
 * If the send fails, the decision rolls back and the approver can try again.
 * The idempotency key is the same for each try, so Ramp does not get two decisions.
 */
async function sendDecisionToRamp(
  tx: Tx,
  audit: RecordAudit,
  request: CardRequest,
  decidedBy: string,
  comment?: string,
): Promise<CardRequest> {
  const decision = request.status === "approved" ? "approve" : "reject";
  const idempotencyKey = decisionKey(request.id);
  await runStep(
    sendApprovalDecisionStep(rampIntegration.client),
    { requestId: request.rampRequestId, decision, decidedBy, comment },
    { integration: rampIntegration.id, idempotencyKey },
  );
  const [row] = await tx
    .update(cardRequests)
    .set({ decisionSentAt: new Date() })
    .where(eq(cardRequests.id, request.id))
    .returning();
  if (!row) throw new Error("Update returned no row");
  await audit({
    action: "ramp-approvals.request.decision_sent",
    entityType: ENTITY_TYPE,
    entityId: request.id,
    data: { rampRequestId: request.rampRequestId, decision, decidedBy, idempotencyKey },
  });
  return row;
}
