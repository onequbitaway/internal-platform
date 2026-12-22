import { Badge } from "@/components/ui/badge";
import type { ApprovalStatus } from "@/platform/approvals/types";

const VARIANT: Record<ApprovalStatus, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "secondary",
  approved: "default",
  rejected: "destructive",
  cancelled: "outline",
};

export function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  return (
    <Badge variant={VARIANT[status]} data-status={status}>
      {status}
    </Badge>
  );
}
