import { Plus } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { buttonVariants } from "@/components/ui/button";
import type { PageContext } from "@/platform/features/types";
import { can } from "@/platform/rbac";
import { permissions } from "../permissions";
import { ageInDays, COUNTRIES } from "../policy";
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
    countryName: COUNTRIES[c.country] ?? c.country,
    riskLevel: c.riskLevel,
    checks: [c.checkIdDocument, c.checkSanctions, c.checkAddress],
    status: c.status,
    approvalCount: c.approvalCount,
    requiredApprovals: c.requiredApprovals,
    requestedByName: c.requestedByName,
    ageDays: ageInDays(c.createdAt, now),
  }));
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="KYC cases"
        description="Customer identity checks. A high-risk case needs 2 approvers."
        actions={
          can(actor, permissions.create) && (
            <Link href="/apps/kyc/new" className={buttonVariants()}>
              <Plus />
              New KYC case
            </Link>
          )
        }
      />
      <KycCasesTable rows={rows} />
    </div>
  );
}
