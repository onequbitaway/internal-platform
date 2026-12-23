import { AuditTrail } from "@/components/AuditTrail";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import type { PageContext } from "@/platform/features/types";
import { listAudit } from "../queries";

export async function AuditPage({ actor, searchParams }: PageContext) {
  const entityType =
    typeof searchParams.entityType === "string" ? searchParams.entityType : undefined;
  const entries = await listAudit(actor, { entityType });
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Audit log"
        description="Every change in every app, newest first. Nobody can change or delete a row."
      />
      <Card>
        <CardContent>
          <AuditTrail entries={entries} showEntity />
        </CardContent>
      </Card>
    </div>
  );
}
