import { notFound } from "next/navigation";
import { ApprovalProgress } from "@/components/ApprovalProgress";
import { AuditTrail } from "@/components/AuditTrail";
import { Avatar } from "@/components/Avatar";
import { Decisions } from "@/components/Decisions";
import { DetailLayout, DetailList, Section } from "@/components/DetailLayout";
import { formatDateTime } from "@/components/format";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import type { PageContext } from "@/platform/features/types";
import { can } from "@/platform/rbac";
import { permissions } from "../permissions";
import { CHECKS, COUNTRIES } from "../policy";
import { getCase } from "../queries";
import { DecisionForm } from "./DecisionForm";
import { CaseStatusBadge, CheckBadge, RiskBadge } from "./KycBadges";
import { NoteForm } from "./NoteForm";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOTE_LABEL = {
  note: "added a note",
  info_request: "requested information",
  response: "answered",
};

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
    <DetailLayout
      header={
        <PageHeader
          back={{ href: "/apps/kyc", label: "KYC review" }}
          title={c.customerName}
          description={`${c.customerType === "business" ? "Business" : "Individual"} in ${COUNTRIES[c.country] ?? c.country}`}
          badges={
            <>
              <CaseStatusBadge status={c.status} />
              <RiskBadge risk={c.riskLevel} />
            </>
          }
        />
      }
      aside={
        <>
          <Section title="Approval">
            <div className="flex flex-col gap-5">
              <ApprovalProgress
                approved={approvalCount}
                required={c.requiredApprovals}
                status={c.status === "info_requested" ? "pending" : c.status}
              />
              {c.status === "info_requested" && (
                <p className="rounded-lg bg-info/10 p-3 text-sm text-info">
                  Waiting for the submitter to answer the request for information.
                </p>
              )}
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
              {showDecision && decisionNote && (
                <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                  {decisionNote}
                </p>
              )}
              {showDecision && !isSubmitter && (canDecide || canRequestInfo) && (
                <DecisionForm
                  caseId={c.id}
                  canApprove={canDecide}
                  canRequestInfo={canRequestInfo}
                />
              )}
            </div>
          </Section>
          {canResubmit && (
            <Section title="Answer the request for information">
              <NoteForm caseId={c.id} intent="resubmit" />
            </Section>
          )}
        </>
      }
    >
      <Section title="Case">
        <DetailList
          items={[
            {
              label: "Customer type",
              value: <span className="capitalize">{c.customerType}</span>,
            },
            { label: "Country", value: `${COUNTRIES[c.country] ?? c.country} (${c.country})` },
            { label: "Risk level", value: <RiskBadge risk={c.riskLevel} /> },
            {
              label: "Submitted by",
              value: (
                <span className="flex flex-wrap items-center gap-2">
                  {c.requestedByName}
                  {c.requestedByType !== "human" && (
                    <StatusBadge tone="info">{c.requestedByType}</StatusBadge>
                  )}
                </span>
              ),
            },
            { label: "Submitted", value: formatDateTime(c.createdAt) },
          ]}
        />
      </Section>
      <Section title="Checks">
        <ul className="grid gap-3 sm:grid-cols-3">
          {CHECKS.map((check) => (
            <li
              key={check.key}
              className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3 text-sm"
            >
              <span className="text-muted-foreground">{check.label}</span>
              <CheckBadge result={c[check.key]} className="self-start" />
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Notes">
        <div className="flex flex-col gap-4">
          {notes.length === 0 ? (
            <p className="text-sm text-muted-foreground">No notes yet.</p>
          ) : (
            <ul className="flex flex-col gap-4 text-sm" data-testid="notes">
              {notes.map((n) => (
                <li key={n.id} className="flex gap-3">
                  <Avatar name={n.authorName} agent={n.authorType === "agent"} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <span className="font-medium">{n.authorName}</span>
                      <span className="text-muted-foreground">{NOTE_LABEL[n.kind]}</span>
                      <time className="ml-auto text-xs text-muted-foreground">
                        {formatDateTime(n.at)}
                      </time>
                    </div>
                    <p
                      className={
                        n.kind === "info_request"
                          ? "mt-1 rounded-lg bg-info/10 p-2.5 whitespace-pre-wrap"
                          : "mt-1 rounded-lg bg-muted/60 p-2.5 whitespace-pre-wrap"
                      }
                    >
                      {n.body}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {can(actor, permissions.note) && <NoteForm caseId={c.id} />}
        </div>
      </Section>
      <Section title="Audit trail">
        <AuditTrail entries={audit} />
      </Section>
    </DetailLayout>
  );
}
