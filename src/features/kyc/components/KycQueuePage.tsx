import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { PageContext } from "@/platform/features/types";
import { can } from "@/platform/rbac";
import { permissions } from "../permissions";
import { ageInDays } from "../policy";
import { listCases } from "../queries";
import { type CaseRow, KycCasesTable } from "./KycCasesTable";

export async function KycQueuePage({ actor }: PageContext) {
  const cases = await listCases(actor);
  const now = new Date();
  const rows: CaseRow[] = cases.map((c) => ({
    id: c.id,
    customerName: c.customerName,
    customerType: c.customerType,
    country: c.country,
    riskLevel: c.riskLevel,
    checks: [c.checkIdDocument, c.checkSanctions, c.checkAddress],
    status: c.status,
    approvals: `${c.approvalCount}/${c.requiredApprovals}`,
    requestedByName: c.requestedByName,
    ageDays: ageInDays(c.createdAt, now),
  }));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">KYC cases</h2>
        {can(actor, permissions.create) && (
          <Link href="/apps/kyc/new" className={buttonVariants()}>
            New KYC case
          </Link>
        )}
      </div>
      <KycCasesTable rows={rows} />
    </div>
  );
}
