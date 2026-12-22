import Link from "next/link";
import { notFound } from "next/navigation";
import { AuditTrail } from "@/components/AuditTrail";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PageContext } from "@/platform/features/types";
import { can } from "@/platform/rbac";
import { permissions } from "../permissions";
import { CHECKS, COUNTRIES } from "../policy";
import { getCase } from "../queries";
import { DecisionForm } from "./DecisionForm";
import { CaseStatusBadge, CheckBadge, RiskBadge } from "./KycBadges";
import { NoteForm } from "./NoteForm";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOTE_LABEL = { note: "note", info_request: "requested information", response: "answered" };
const time = (d: Date) => d.toISOString().slice(0, 16).replace("T", " ");

export async function KycCasePage({ actor, params }: PageContext) {
  const id = params.id ?? "";
  if (!UUID.test(id)) notFound();
  const found = await getCase(actor, id);
  if (!found) notFound();
  const { kycCase: c, decisions, notes, audit } = found;
  const approvalCount = decisions.filter((d) => d.decision === "approve").length;
  const canApprove = can(actor, permissions.approve) || can(actor, permissions.reject);
  const canRequestInfo = can(actor, permissions.requestInfo);
  const showDecision = c.status === "pending" && (canApprove || canRequestInfo);
  const isSubmitter = c.requestedBy === actor.id;
  const alreadyDecided = decisions.some((d) => d.approverId === actor.id);
  const canDecide = canApprove && !alreadyDecided;
  const decisionNote = isSubmitter
    ? "You submitted this case. A different analyst must decide (maker-checker)."
    : alreadyDecided
      ? "You recorded a decision on this case. A second approver must approve or reject it."
      : null;
  const canResubmit =
    c.status === "info_requested" && c.requestedBy === actor.id && can(actor, permissions.create);

  return (
    <div className="flex flex-col gap-4">
      <Link href="/apps/kyc" className="text-sm underline">
        Back to the queue
      </Link>
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-semibold">{c.customerName}</h2>
        <CaseStatusBadge status={c.status} />
        <RiskBadge risk={c.riskLevel} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Case</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1 text-sm">
              <dt className="text-muted-foreground">Customer type</dt>
              <dd>{c.customerType}</dd>
              <dt className="text-muted-foreground">Country</dt>
              <dd>
                {COUNTRIES[c.country] ?? c.country} ({c.country})
              </dd>
              <dt className="text-muted-foreground">Risk level</dt>
              <dd>{c.riskLevel}</dd>
              <dt className="text-muted-foreground">Submitted by</dt>
              <dd>
                {c.requestedByName} ({c.requestedByType}), {time(c.createdAt)}
              </dd>
              <dt className="text-muted-foreground">Approvals</dt>
              <dd data-testid="approval-count">
                {approvalCount} of {c.requiredApprovals}
              </dd>
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Checks</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-[max-content_1fr] items-center gap-x-6 gap-y-2 text-sm">
              {CHECKS.map((check) => (
                <div key={check.key} className="contents">
                  <dt className="text-muted-foreground">{check.label}</dt>
                  <dd>
                    <CheckBadge result={c[check.key]} />
                  </dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>

      {decisions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Decisions</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-1 text-sm">
              {decisions.map((d) => (
                <li key={d.id}>
                  <span className="font-medium">{d.approverName}</span> {d.decision}d
                  {d.comment ? `: ${d.comment}` : ""}{" "}
                  <span className="text-muted-foreground">{time(d.at)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {showDecision && (
        <Card>
          <CardHeader>
            <CardTitle>Decision</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {decisionNote && <p className="text-sm text-muted-foreground">{decisionNote}</p>}
            {!isSubmitter && (canDecide || canRequestInfo) && (
              <DecisionForm caseId={c.id} canApprove={canDecide} canRequestInfo={canRequestInfo} />
            )}
          </CardContent>
        </Card>
      )}

      {canResubmit && (
        <Card>
          <CardHeader>
            <CardTitle>Answer the request for information</CardTitle>
          </CardHeader>
          <CardContent>
            <NoteForm caseId={c.id} intent="resubmit" />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Notes</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {notes.length === 0 ? (
            <p className="text-sm text-muted-foreground">No notes.</p>
          ) : (
            <ul className="flex flex-col gap-2 text-sm" data-testid="notes">
              {notes.map((n) => (
                <li key={n.id} className="rounded border p-2">
                  <div className="text-muted-foreground">
                    <span className="font-medium text-foreground">{n.authorName}</span>{" "}
                    {NOTE_LABEL[n.kind]}, {time(n.at)}
                  </div>
                  <p className="whitespace-pre-wrap">{n.body}</p>
                </li>
              ))}
            </ul>
          )}
          {can(actor, permissions.note) && <NoteForm caseId={c.id} />}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Audit trail</CardTitle>
        </CardHeader>
        <CardContent>
          <AuditTrail entries={audit} />
        </CardContent>
      </Card>
    </div>
  );
}
