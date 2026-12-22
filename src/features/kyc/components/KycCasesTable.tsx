"use client";

import { type ColumnDef, DataTable } from "@/components/DataTable";
import {
  AGE_BANDS,
  CASE_STATUSES,
  type CaseStatus,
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
  riskLevel: RiskLevel;
  checks: CheckResult[];
  status: CaseStatus;
  approvals: string;
  requestedByName: string;
  ageDays: number;
}

const columns: ColumnDef<CaseRow, unknown>[] = [
  { accessorKey: "customerName", header: "Customer" },
  { accessorKey: "customerType", header: "Type" },
  { accessorKey: "country", header: "Country" },
  {
    accessorKey: "riskLevel",
    header: "Risk",
    cell: ({ row }) => <RiskBadge risk={row.original.riskLevel} />,
    filterFn: "equalsString",
  },
  {
    id: "checks",
    header: "ID / Sanctions / Address",
    enableGlobalFilter: false,
    enableSorting: false,
    cell: ({ row }) => (
      <span className="flex gap-1">
        {row.original.checks.map((r, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the three checks have a fixed order.
          <CheckBadge key={i} result={r} />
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
  { accessorKey: "approvals", header: "Approvals", enableGlobalFilter: false },
  { accessorKey: "requestedByName", header: "Submitted by" },
  {
    id: "age",
    accessorKey: "ageDays",
    header: "Age (days)",
    enableGlobalFilter: false,
    filterFn: (row, _id, value: string) => inAgeBand(value, row.original.ageDays),
  },
];

const filters = [
  {
    columnId: "status",
    label: "Status",
    options: CASE_STATUSES.map((s) => ({ label: s.replace("_", " "), value: s })),
  },
  {
    columnId: "riskLevel",
    label: "Risk",
    options: RISK_LEVELS.map((r) => ({ label: r, value: r })),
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
