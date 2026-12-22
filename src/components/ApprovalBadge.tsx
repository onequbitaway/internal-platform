import type { ApprovalStatus } from "@/platform/approvals/types";
import { StatusBadge, type Tone } from "./StatusBadge";

const STATUS: Record<ApprovalStatus, { label: string; tone: Tone }> = {
  pending: { label: "Pending", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  const s = STATUS[status];
  return (
    <StatusBadge tone={s.tone} data-status={status}>
      {s.label}
    </StatusBadge>
  );
}
