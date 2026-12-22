import { AuditTrail } from "@/components/AuditTrail";
import type { PageContext } from "@/platform/features/types";
import { listAudit } from "../queries";

export async function AuditPage({ actor, searchParams }: PageContext) {
  const entityType =
    typeof searchParams.entityType === "string" ? searchParams.entityType : undefined;
  const entries = await listAudit(actor, { entityType });
  return <AuditTrail entries={entries} showEntity />;
}
