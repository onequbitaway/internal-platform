import Link from "next/link";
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
    approvals: `${r.approvalCount}/${r.requiredApprovals}`,
    requestedByName: r.requestedByName,
    ageDays: ageInDays(r.createdAt, now),
  }));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Refund requests</h2>
        {can(actor, permissions.create) && (
          <Link href="/apps/refunds/new" className={buttonVariants()}>
            New refund request
          </Link>
        )}
      </div>
      <RefundsTable rows={rows} />
    </div>
  );
}
