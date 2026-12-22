import { Check, Clock, type LucideIcon, TriangleAlert, X } from "lucide-react";
import { StatusBadge, type Tone } from "@/components/StatusBadge";
import type { CaseStatus, CheckResult, RiskLevel } from "../policy";

const STATUS: Record<CaseStatus, { label: string; tone: Tone }> = {
  pending: { label: "Pending", tone: "warning" },
  info_requested: { label: "Info requested", tone: "info" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
};

const RISK: Record<RiskLevel, Tone> = {
  low: "neutral",
  medium: "warning",
  high: "danger",
};

const CHECK: Record<CheckResult, Tone> = {
  pending: "neutral",
  pass: "success",
  review: "warning",
  fail: "danger",
};

const CHECK_ICON: Record<CheckResult, LucideIcon> = {
  pending: Clock,
  pass: Check,
  review: TriangleAlert,
  fail: X,
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const s = STATUS[status];
  return (
    <StatusBadge tone={s.tone} data-status={status}>
      {s.label}
    </StatusBadge>
  );
}

export function RiskBadge({ risk }: { risk: RiskLevel }) {
  return (
    <StatusBadge tone={RISK[risk]} dot={false}>
      {capitalize(risk)} risk
    </StatusBadge>
  );
}

export function CheckBadge({
  result,
  label,
  className,
}: {
  result: CheckResult;
  label?: string;
  className?: string;
}) {
  if (!label) {
    return (
      <StatusBadge tone={CHECK[result]} className={className}>
        {capitalize(result)}
      </StatusBadge>
    );
  }
  const Icon = CHECK_ICON[result];
  return (
    <StatusBadge
      tone={CHECK[result]}
      dot={false}
      className={className}
      title={`${label}: ${result}`}
    >
      <Icon className="size-3" aria-hidden />
      {label}
      <span className="sr-only">: {result}</span>
    </StatusBadge>
  );
}
