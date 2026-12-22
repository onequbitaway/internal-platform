import { eq } from "drizzle-orm";
import { withAudit } from "@/platform/audit";
import type { Actor } from "@/platform/auth/actor";
import type { Tx } from "@/platform/db/client";
import { NotFoundError, RuleViolationError } from "@/platform/errors";
import { requirePermission } from "@/platform/rbac";
import { permissions } from "./permissions";
import {
  type CaseNoteInput,
  type CaseSubject,
  caseNoteInput,
  checkRequestInfo,
  checkResubmit,
  type DecideCaseInput,
  decideCase,
  decideCaseInput,
  type OpenCaseInput,
  openCaseInput,
  requiredApprovalsFor,
} from "./policy";
import { kycCases, kycDecisions, kycNotes } from "./schema";

export const ENTITY_TYPE = "kyc.case";

function author(actor: Actor) {
  return { authorId: actor.id, authorName: actor.name, authorType: actor.type };
}

async function lockCase(tx: Tx, caseId: string) {
  const [row] = await tx.select().from(kycCases).where(eq(kycCases.id, caseId)).for("update");
  if (!row) throw new NotFoundError(`KYC case ${caseId} not found`);
  const decisions = await tx.select().from(kycDecisions).where(eq(kycDecisions.caseId, caseId));
  const subject: CaseSubject = {
    requesterId: row.requestedBy,
    riskLevel: row.riskLevel,
    status: row.status,
    decisions: decisions.map((d) => ({ approverId: d.approverId, decision: d.decision, at: d.at })),
  };
  return { row, decisions, subject };
}

// The server action (human) and the MCP tool (agent) both use this function. One permission check, one audit row.
export async function openCase(actor: Actor, input: OpenCaseInput) {
  requirePermission(actor, permissions.create);
  const { note, ...data } = openCaseInput.parse(input);
  const requiredApprovals = requiredApprovalsFor(data.riskLevel);
  return withAudit(actor, async (tx, audit) => {
    const [row] = await tx
      .insert(kycCases)
      .values({
        ...data,
        requiredApprovals,
        requestedBy: actor.id,
        requestedByName: actor.name,
        requestedByType: actor.type,
      })
      .returning();
    if (!row) throw new Error("Insert returned no row");
    if (note)
      await tx
        .insert(kycNotes)
        .values({ caseId: row.id, kind: "note", body: note, ...author(actor) });
    await audit({
      action: "kyc.case.created",
      entityType: ENTITY_TYPE,
      entityId: row.id,
      data: { ...data, note, requiredApprovals, status: row.status },
    });
    return row;
  });
}

/** Approve, reject or request more information. Approve and reject are humanOnly. */
export async function decideKycCase(actor: Actor, input: DecideCaseInput) {
  const data = decideCaseInput.parse(input);
  requirePermission(
    actor,
    data.decision === "approve"
      ? permissions.approve
      : data.decision === "reject"
        ? permissions.reject
        : permissions.requestInfo,
  );
  return withAudit(actor, async (tx, audit) => {
    const { row, decisions, subject } = await lockCase(tx, data.caseId);

    if (data.decision === "request_info") {
      if (!data.comment)
        throw new RuleViolationError("Tell the submitter which information you need");
      const status = checkRequestInfo(subject, actor);
      await tx.insert(kycNotes).values({
        caseId: row.id,
        kind: "info_request",
        body: data.comment,
        ...author(actor),
      });
      const [updated] = await tx
        .update(kycCases)
        .set({ status })
        .where(eq(kycCases.id, row.id))
        .returning();
      await audit({
        action: "kyc.case.info_requested",
        entityType: ENTITY_TYPE,
        entityId: row.id,
        data: { comment: data.comment, from: row.status, to: status },
      });
      return updated;
    }

    const result = decideCase(subject, actor, data.decision, data.comment || undefined);
    await tx.insert(kycDecisions).values({
      caseId: row.id,
      approverId: actor.id,
      approverName: actor.name,
      decision: result.decision.decision,
      comment: result.decision.comment ?? null,
      at: result.decision.at,
    });
    const status = result.status as "pending" | "approved" | "rejected";
    const [updated] = await tx
      .update(kycCases)
      .set({ status, decidedAt: status === "pending" ? null : result.decision.at })
      .where(eq(kycCases.id, row.id))
      .returning();
    await audit({
      action: status === "pending" ? "kyc.case.approval_recorded" : `kyc.case.${status}`,
      entityType: ENTITY_TYPE,
      entityId: row.id,
      data: {
        decision: result.decision.decision,
        comment: result.decision.comment,
        from: row.status,
        to: status,
        approvals:
          decisions.filter((d) => d.decision === "approve").length +
          (result.decision.decision === "approve" ? 1 : 0),
        requiredApprovals: row.requiredApprovals,
      },
    });
    return updated;
  });
}

/** The submitter answers a request for information. The case goes back to the queue. */
export async function resubmitCase(actor: Actor, input: CaseNoteInput) {
  requirePermission(actor, permissions.create);
  const data = caseNoteInput.parse(input);
  return withAudit(actor, async (tx, audit) => {
    const { row, subject } = await lockCase(tx, data.caseId);
    const status = checkResubmit(subject, actor);
    await tx
      .insert(kycNotes)
      .values({ caseId: row.id, kind: "response", body: data.body, ...author(actor) });
    const [updated] = await tx
      .update(kycCases)
      .set({ status })
      .where(eq(kycCases.id, row.id))
      .returning();
    await audit({
      action: "kyc.case.resubmitted",
      entityType: ENTITY_TYPE,
      entityId: row.id,
      data: { body: data.body, from: row.status, to: status },
    });
    return updated;
  });
}

export async function addCaseNote(actor: Actor, input: CaseNoteInput) {
  requirePermission(actor, permissions.note);
  const data = caseNoteInput.parse(input);
  return withAudit(actor, async (tx, audit) => {
    const [found] = await tx
      .select({ id: kycCases.id })
      .from(kycCases)
      .where(eq(kycCases.id, data.caseId));
    if (!found) throw new NotFoundError(`KYC case ${data.caseId} not found`);
    const [note] = await tx
      .insert(kycNotes)
      .values({ caseId: data.caseId, kind: "note", body: data.body, ...author(actor) })
      .returning();
    if (!note) throw new Error("Insert returned no row");
    await audit({
      action: "kyc.case.note_added",
      entityType: ENTITY_TYPE,
      entityId: data.caseId,
      data: { noteId: note.id, body: data.body },
    });
    return note;
  });
}
