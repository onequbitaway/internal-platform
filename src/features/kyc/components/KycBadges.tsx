import { Badge } from "@/components/ui/badge";
import type { CaseStatus, CheckResult, RiskLevel } from "../policy";

type Variant = "default" | "secondary" | "destructive" | "outline";

const STATUS: Record<CaseStatus, { label: string; variant: Variant }> = {
  pending: { label: "pending", variant: "secondary" },
  info_requested: { label: "info requested", variant: "outline" },
  approved: { label: "approved", variant: "default" },
  rejected: { label: "rejected", variant: "destructive" },
};

const RISK: Record<RiskLevel, Variant> = {
  low: "outline",
  medium: "secondary",
  high: "destructive",
};

const CHECK: Record<CheckResult, Variant> = {
  pending: "outline",
  pass: "default",
  review: "secondary",
  fail: "destructive",
};

export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const s = STATUS[status];
  return (
    <Badge variant={s.variant} data-status={status}>
      {s.label}
    </Badge>
  );
}

export function RiskBadge({ risk }: { risk: RiskLevel }) {
  return <Badge variant={RISK[risk]}>{risk}</Badge>;
}

export function CheckBadge({ result }: { result: CheckResult }) {
  return <Badge variant={CHECK[result]}>{result}</Badge>;
}
