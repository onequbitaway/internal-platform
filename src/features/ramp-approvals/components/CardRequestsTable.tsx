"use client";

import { ApprovalBadge } from "@/components/ApprovalBadge";
import { type ColumnDef, DataTable } from "@/components/DataTable";
import type { ApprovalStatus } from "@/platform/approvals/types";
import { AGE_BANDS, AMOUNT_BANDS, formatCents, inBand } from "../policy";

export interface CardRequestRow {
  id: string;
  rampRequestId: string;
  title: string;
  amountCents: number;
  currency: string;
  requesterEmail: string;
  status: ApprovalStatus;
  approvals: string;
  sent: string;
  ageDays: number;
}

const columns: ColumnDef<CardRequestRow, unknown>[] = [
  { accessorKey: "title", header: "Request" },
  {
    id: "amount",
    accessorKey: "amountCents",
    header: "Amount",
    cell: ({ row }) => formatCents(row.original.amountCents, row.original.currency),
    filterFn: (row, _id, value: string) => inBand(AMOUNT_BANDS, value, row.original.amountCents),
  },
  { accessorKey: "requesterEmail", header: "Requester" },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <ApprovalBadge status={row.original.status} />,
    filterFn: "equalsString",
  },
  { accessorKey: "approvals", header: "Approvals", enableGlobalFilter: false },
  { accessorKey: "sent", header: "Sent to Ramp", enableGlobalFilter: false },
  { accessorKey: "rampRequestId", header: "Ramp ID" },
  {
    id: "age",
    accessorKey: "ageDays",
    header: "Age (days)",
    enableGlobalFilter: false,
    filterFn: (row, _id, value: string) => inBand(AGE_BANDS, value, row.original.ageDays),
  },
];

const filters = [
  {
    columnId: "status",
    label: "Status",
    options: ["pending", "approved", "rejected"].map((s) => ({ label: s, value: s })),
  },
  { columnId: "amount", label: "Amount", options: AMOUNT_BANDS },
  { columnId: "age", label: "Age", options: AGE_BANDS },
];

export function CardRequestsTable({ rows }: { rows: CardRequestRow[] }) {
  return (
    <DataTable
      data={rows}
      columns={columns}
      filters={filters}
      rowHref={(r) => `/apps/ramp-approvals/${r.id}`}
      searchPlaceholder="Search request, requester or Ramp ID"
    />
  );
}
