import { Plus } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { buttonVariants } from "@/components/ui/button";
import type { PageContext } from "@/platform/features/types";
import { can } from "@/platform/rbac";
import { permissions } from "../permissions";
import { ageInDays } from "../policy";
import { listRefunds } from "../queries";
import { type RefundRow, RefundsTable } from "./RefundsTable";

export async function RefundsPage({ actor }: PageContext) {
  const refunds = await listRefunds(actor);
  const now = new Date();
  const rows: RefundRow[] = refunds.map((r) => ({
    id: r.id,
    customerName: r.customerName,
    paymentReference: r.paymentReference,
    amountCents: r.amountCents,
    currency: r.currency,
    status: r.status,
    approvalCount: r.approvalCount,
    requiredApprovals: r.requiredApprovals,
    requestedByName: r.requestedByName,
    ageDays: ageInDays(r.createdAt, now),
  }));
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Refund requests"
        description="Customer refunds. $5,000.00 and above needs 2 approvers."
        actions={
          can(actor, permissions.create) && (
            <Link href="/apps/refunds/new" className={buttonVariants()}>
              <Plus />
              New refund request
            </Link>
          )
        }
      />
      <RefundsTable rows={rows} />
    </div>
  );
}
