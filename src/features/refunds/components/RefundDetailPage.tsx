import Link from "next/link";
import { notFound } from "next/navigation";
import { ApprovalBadge } from "@/components/ApprovalBadge";
import { AuditTrail } from "@/components/AuditTrail";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

  return (
    <div className="flex flex-col gap-4">
      <Link href="/apps/refunds" className="text-sm underline">
        Back to the queue
      </Link>
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-semibold">
          Refund {formatCents(refund.amountCents, refund.currency)} to {refund.customerName}
        </h2>
        <ApprovalBadge status={refund.status} />
      </div>
      <Card>
        <CardContent>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Customer</dt>
            <dd>
              {refund.customerName} ({refund.customerEmail})
            </dd>
            <dt className="text-muted-foreground">Payment</dt>
            <dd>{refund.paymentReference}</dd>
            <dt className="text-muted-foreground">Amount</dt>
            <dd>{formatCents(refund.amountCents, refund.currency)}</dd>
            <dt className="text-muted-foreground">Reason</dt>
            <dd className="whitespace-pre-wrap">{refund.reason}</dd>
            <dt className="text-muted-foreground">Requested by</dt>
            <dd>
              {refund.requestedByName} ({refund.requestedByType}),{" "}
              {refund.createdAt.toISOString().slice(0, 16).replace("T", " ")}
            </dd>
            <dt className="text-muted-foreground">Approvals</dt>
            <dd data-testid="approval-count">
              {approvalCount} of {refund.requiredApprovals}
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
                  <span className="text-muted-foreground">
                    {d.at.toISOString().slice(0, 16).replace("T", " ")}
                  </span>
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
              <DecisionForm refundId={refund.id} />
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
