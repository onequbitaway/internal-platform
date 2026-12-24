import { notFound } from "next/navigation";
import { ApprovalBadge } from "@/components/ApprovalBadge";
import { ApprovalProgress } from "@/components/ApprovalProgress";
import { AuditTrail } from "@/components/AuditTrail";
import { Decisions } from "@/components/Decisions";
import { DetailLayout, DetailList, Section } from "@/components/DetailLayout";
import { formatDateTime } from "@/components/format";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import type { PageContext } from "@/platform/features/types";
import { can } from "@/platform/rbac";
import { permissions } from "../permissions";
import { formatCents } from "../policy";
import { getRefund } from "../queries";
import { DecisionForm } from "./DecisionForm";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function RefundDetailPage({ actor, params }: PageContext) {
  const id = params.id ?? "";
  if (!UUID.test(id)) notFound();
  const found = await getRefund(actor, id);
  if (!found) notFound();
  const { refund, decisions, audit } = found;
  const approvalCount = decisions.filter((d) => d.decision === "approve").length;
  const canDecide =
    refund.status === "pending" &&
    (can(actor, permissions.approve) || can(actor, permissions.reject));
  const blocked =
    refund.requestedBy === actor.id
      ? "You made this request. A different approver must decide (maker-checker)."
      : decisions.some((d) => d.approverId === actor.id)
        ? "You recorded a decision on this request. A second approver must decide."
        : null;
  const amount = formatCents(refund.amountCents, refund.currency);

  return (
    <DetailLayout
      header={
        <PageHeader
          back={{ href: "/apps/refunds", label: "Refunds" }}
          title={`Refund ${amount} to ${refund.customerName}`}
          description={`Payment ${refund.paymentReference}`}
          badges={<ApprovalBadge status={refund.status} />}
        />
      }
      aside={
        <Section title="Approval">
          <div className="flex flex-col gap-5">
            <ApprovalProgress
              approved={approvalCount}
              required={refund.requiredApprovals}
              status={refund.status}
            />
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
                <DecisionForm refundId={refund.id} />
              ))}
          </div>
        </Section>
      }
    >
      <Section title="Refund">
        <DetailList
          items={[
            { label: "Amount", value: <span className="font-medium">{amount}</span> },
            { label: "Payment", value: refund.paymentReference },
            {
              label: "Customer",
              value: (
                <span className="flex flex-col">
                  {refund.customerName}
                  <span className="text-muted-foreground">{refund.customerEmail}</span>
                </span>
              ),
            },
            {
              label: "Requested by",
              value: (
                <span className="flex flex-wrap items-center gap-2">
                  {refund.requestedByName}
                  {refund.requestedByType !== "human" && (
                    <StatusBadge tone="info">{refund.requestedByType}</StatusBadge>
                  )}
                </span>
              ),
            },
            { label: "Requested", value: formatDateTime(refund.createdAt) },
            {
              label: "Reason",
              value: <span className="whitespace-pre-wrap">{refund.reason}</span>,
              wide: true,
            },
            ...(refund.internalNote
              ? [
                  {
                    label: "Internal note",
                    value: <span className="whitespace-pre-wrap">{refund.internalNote}</span>,
                    wide: true,
                  },
                ]
              : []),
          ]}
        />
      </Section>
      <Section title="Audit trail">
        <AuditTrail entries={audit} />
      </Section>
    </DetailLayout>
  );
}
