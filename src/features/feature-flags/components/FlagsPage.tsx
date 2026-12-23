import { Plus } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { buttonVariants } from "@/components/ui/button";
import type { PageContext } from "@/platform/features/types";
import { can } from "@/platform/rbac";
import { permissions } from "../permissions";
import { listFlags } from "../queries";
import { type FlagRow, FlagsTable } from "./FlagsTable";

export async function FlagsPage({ actor }: PageContext) {
  const flags = await listFlags(actor);
  const rows: FlagRow[] = flags.map((f) => ({
    key: f.key,
    description: f.description,
    owner: f.owner,
    ...f.values,
    pending: f.pendingRequestId ? "yes" : "no",
  }));
  const pending = rows.filter((r) => r.pending === "yes").length;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Feature flags"
        description={`${pending} production change ${pending === 1 ? "request waits" : "requests wait"} for approval.`}
        actions={
          can(actor, permissions.create) && (
            <Link href="/apps/feature-flags/new" className={buttonVariants()}>
              <Plus />
              New flag
            </Link>
          )
        }
      />
      <FlagsTable rows={rows} />
    </div>
  );
}
