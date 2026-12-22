import { CircleAlert, CircleCheck, Clock, ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { ApprovalBadge } from "@/components/ApprovalBadge";
import { ApprovalProgress } from "@/components/ApprovalProgress";
import { AuditTrail } from "@/components/AuditTrail";
import { Decisions } from "@/components/Decisions";
import { DetailLayout, DetailList, Section } from "@/components/DetailLayout";
import { formatDateTime } from "@/components/format";
import { PageHeader } from "@/components/PageHeader";
import type { PageContext } from "@/platform/features/types";
import { can } from "@/platform/rbac";
import { permissions } from "../permissions";
import { formatCents, normalizeEmail } from "../policy";
import { getCardRequest } from "../queries";
import { actorEmail } from "../service";
import { DecisionForm } from "./DecisionForm";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
  const amount = formatCents(request.amountCents, request.currency);

  const sent = request.decisionSentAt ? (
    <span className="inline-flex items-center gap-1.5 text-success">
      <CircleCheck className="size-4" />
      Sent {formatDateTime(request.decisionSentAt)}
    </span>
  ) : request.status === "pending" ? (
    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
      <Clock className="size-4" />
      Not yet. The final decision goes to Ramp.
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-destructive">
      <CircleAlert className="size-4" />
      The send to Ramp failed.
    </span>
  );

  return (
    <DetailLayout
      header={
        <PageHeader
          back={{ href: "/apps/ramp-approvals", label: "Card approvals" }}
          title={request.title}
          description={`${amount} card spend request from Ramp`}
          badges={<ApprovalBadge status={request.status} />}
        />
      }
      aside={
        <Section title="Approval">
          <div className="flex flex-col gap-5">
            <ApprovalProgress
              approved={approvalCount}
              required={request.requiredApprovals}
              status={request.status}
            />
            <div className="flex flex-col gap-1 text-sm" data-testid="decision-sent">
              <span className="text-xs font-medium text-muted-foreground">Sent to Ramp</span>
              {sent}
            </div>
            {decisions.length > 0 && (
              <Decisions
                items={decisions.map((d) => ({
                  id: d.id,
                  name: d.approverName,
                  decision: d.decision,
                  comment: d.comment,
                  at: d.at,
                }))}
              />
            )}
            {canDecide &&
              (blocked ? (
                <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">{blocked}</p>
              ) : (
                <DecisionForm requestId={request.id} />
              ))}
          </div>
        </Section>
      }
    >
      <Section title="Request">
        <DetailList
          items={[
            { label: "Amount", value: <span className="font-medium">{amount}</span> },
            { label: "Requester", value: request.requesterEmail },
            {
              label: "Ramp request",
              value: request.url ? (
                <a
                  href={request.url}
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  {request.rampRequestId}
                  <ExternalLink className="size-3.5" />
                </a>
              ) : (
                request.rampRequestId
              ),
            },
            { label: "Received", value: formatDateTime(request.createdAt) },
          ]}
        />
      </Section>
      <Section title="Audit trail">
        <AuditTrail entries={audit} />
      </Section>
    </DetailLayout>
  );
}
