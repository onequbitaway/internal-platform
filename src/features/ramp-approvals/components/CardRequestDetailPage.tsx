import Link from "next/link";
import { notFound } from "next/navigation";
import { ApprovalBadge } from "@/components/ApprovalBadge";
import { AuditTrail } from "@/components/AuditTrail";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PageContext } from "@/platform/features/types";
import { can } from "@/platform/rbac";
import { permissions } from "../permissions";
import { formatCents, normalizeEmail } from "../policy";
import { getCardRequest } from "../queries";
import { actorEmail } from "../service";
import { DecisionForm } from "./DecisionForm";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const time = (d: Date) => d.toISOString().slice(0, 16).replace("T", " ");

export async function CardRequestDetailPage({ actor, params }: PageContext) {
  const id = params.id ?? "";
  if (!UUID.test(id)) notFound();
  const found = await getCardRequest(actor, id);
  if (!found) notFound();
  const { request, decisions, audit } = found;
  const email = normalizeEmail((await actorEmail(actor)) ?? "");
  const approvalCount = decisions.filter((d) => d.decision === "approve").length;
  const canDecide =
    request.status === "pending" &&
    (can(actor, permissions.approve) || can(actor, permissions.reject));
  const blocked =
    normalizeEmail(request.requesterEmail) === email
      ? "You made this request. A different approver must decide (maker-checker)."
      : decisions.some((d) => normalizeEmail(d.approverEmail) === email)
        ? "You recorded a decision on this request. A second approver must decide."
        : null;

  return (
    <div className="flex flex-col gap-4">
      <Link href="/apps/ramp-approvals" className="text-sm underline">
        Back to the queue
      </Link>
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-semibold">
          {request.title}: {formatCents(request.amountCents, request.currency)}
        </h2>
        <ApprovalBadge status={request.status} />
      </div>
      <Card>
        <CardContent>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Amount</dt>
            <dd>{formatCents(request.amountCents, request.currency)}</dd>
            <dt className="text-muted-foreground">Requester</dt>
            <dd>{request.requesterEmail}</dd>
            <dt className="text-muted-foreground">Ramp request</dt>
            <dd>
              {request.url ? (
                <a href={request.url} className="underline" target="_blank" rel="noreferrer">
                  {request.rampRequestId}
                </a>
              ) : (
                request.rampRequestId
              )}
            </dd>
            <dt className="text-muted-foreground">Received</dt>
            <dd>{time(request.createdAt)}</dd>
            <dt className="text-muted-foreground">Approvals</dt>
            <dd data-testid="approval-count">
              {approvalCount} of {request.requiredApprovals}
            </dd>
            <dt className="text-muted-foreground">Sent to Ramp</dt>
            <dd data-testid="decision-sent">
              {request.decisionSentAt
                ? `Yes, ${time(request.decisionSentAt)}`
                : request.status === "pending"
                  ? "Not yet. The final decision goes to Ramp."
                  : "No. The send to Ramp failed."}
            </dd>
          </dl>
        </CardContent>
      </Card>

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

      {canDecide && (
        <Card>
          <CardHeader>
            <CardTitle>Decision</CardTitle>
          </CardHeader>
          <CardContent>
            {blocked ? (
              <p className="text-sm text-muted-foreground">{blocked}</p>
            ) : (
              <DecisionForm requestId={request.id} />
            )}
          </CardContent>
        </Card>
      )}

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
