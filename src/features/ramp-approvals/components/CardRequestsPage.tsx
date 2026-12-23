import { PageHeader } from "@/components/PageHeader";
import type { PageContext } from "@/platform/features/types";
import { ageInDays, formatCents, TWO_APPROVER_THRESHOLD_CENTS } from "../policy";
import { listCardRequests } from "../queries";
import { type CardRequestRow, CardRequestsTable } from "./CardRequestsTable";

export async function CardRequestsPage({ actor }: PageContext) {
  const requests = await listCardRequests(actor);
  const now = new Date();
  const rows: CardRequestRow[] = requests.map((r) => ({
    id: r.id,
    rampRequestId: r.rampRequestId,
    title: r.title,
    amountCents: r.amountCents,
    currency: r.currency,
    requesterEmail: r.requesterEmail,
    status: r.status,
    approvalCount: r.approvalCount,
    requiredApprovals: r.requiredApprovals,
    sent: r.decisionSentAt ? "yes" : r.status === "pending" ? "" : "no",
    ageDays: ageInDays(r.createdAt, now),
  }));
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Ramp card spend requests"
        description={`Ramp sends each request here. ${formatCents(TWO_APPROVER_THRESHOLD_CENTS)} and above needs 2 approvers.`}
      />
      <CardRequestsTable rows={rows} />
    </div>
  );
}
