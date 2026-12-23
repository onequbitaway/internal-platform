"use client";

import { ApprovalProgress } from "@/components/ApprovalProgress";
import { type ColumnDef, DataTable } from "@/components/DataTable";
import { formatAge } from "@/components/format";
import {
  AGE_BANDS,
  CASE_STATUSES,
  type CaseStatus,
  CHECKS,
  type CheckResult,
  inAgeBand,
  RISK_LEVELS,
  type RiskLevel,
} from "../policy";
import { CaseStatusBadge, CheckBadge, RiskBadge } from "./KycBadges";

export interface CaseRow {
  id: string;
  customerName: string;
  customerType: string;
  country: string;
  countryName: string;
  riskLevel: RiskLevel;
  checks: CheckResult[];
  status: CaseStatus;
  approvalCount: number;
  requiredApprovals: number;
  requestedByName: string;
  ageDays: number;
}

const SHORT_CHECK_LABELS = ["ID", "Sanctions", "Address"];

const columns: ColumnDef<CaseRow, unknown>[] = [
  {
    id: "customerName",
    accessorFn: (r) => `${r.customerName} ${r.customerType} ${r.countryName} ${r.country}`,
    header: "Customer",
    sortingFn: (a, b) => a.original.customerName.localeCompare(b.original.customerName),
    cell: ({ row }) => (
      <span className="flex flex-col">
        {row.original.customerName}
        <span className="text-xs font-normal text-muted-foreground capitalize">
          {row.original.customerType}, {row.original.countryName}
        </span>
      </span>
    ),
  },
  {
    accessorKey: "riskLevel",
    header: "Risk",
    cell: ({ row }) => <RiskBadge risk={row.original.riskLevel} />,
    filterFn: "equalsString",
  },
  {
    id: "checks",
    header: "Checks",
    enableGlobalFilter: false,
    enableSorting: false,
    cell: ({ row }) => (
      <span className="flex max-w-56 flex-wrap gap-1">
        {row.original.checks.map((r, i) => (
          <CheckBadge
            key={CHECKS[i]?.key ?? i}
            result={r}
            label={SHORT_CHECK_LABELS[i] ?? CHECKS[i]?.label}
          />
        ))}
      </span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <CaseStatusBadge status={row.original.status} />,
    filterFn: "equalsString",
  },
  {
    id: "approvals",
    accessorFn: (r) => r.approvalCount / Math.max(r.requiredApprovals, 1),
    header: "Approvals",
    enableGlobalFilter: false,
    cell: ({ row }) => (
      <ApprovalProgress
        size="sm"
        approved={row.original.approvalCount}
        required={row.original.requiredApprovals}
        status={row.original.status}
      />
    ),
  },
  { accessorKey: "requestedByName", header: "Submitted by" },
  {
    id: "age",
    accessorKey: "ageDays",
    header: "Submitted",
    meta: { align: "right" },
    enableGlobalFilter: false,
    cell: ({ row }) => (
      <span className="text-muted-foreground">{formatAge(row.original.ageDays)}</span>
    ),
    filterFn: (row, _id, value: string) => inAgeBand(value, row.original.ageDays),
  },
];

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const filters = [
  {
    columnId: "status",
    label: "Status",
    options: CASE_STATUSES.map((s) => ({ label: capitalize(s.replace("_", " ")), value: s })),
  },
  {
    columnId: "riskLevel",
    label: "Risk",
    options: RISK_LEVELS.map((r) => ({ label: capitalize(r), value: r })),
  },
  { columnId: "age", label: "Age", options: AGE_BANDS },
];

export function KycCasesTable({ rows }: { rows: CaseRow[] }) {
  return (
    <DataTable
      data={rows}
      columns={columns}
      filters={filters}
      rowHref={(r) => `/apps/kyc/${r.id}`}
      searchPlaceholder="Search customer, country or submitter"
    />
  );
}
