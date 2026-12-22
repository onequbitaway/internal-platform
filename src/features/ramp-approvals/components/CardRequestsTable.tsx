"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { ApprovalBadge } from "@/components/ApprovalBadge";
import { ApprovalProgress } from "@/components/ApprovalProgress";
import { type ColumnDef, DataTable } from "@/components/DataTable";
import { formatAge } from "@/components/format";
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
  approvalCount: number;
  requiredApprovals: number;
  sent: "yes" | "no" | "";
  ageDays: number;
}

const columns: ColumnDef<CardRequestRow, unknown>[] = [
  {
    id: "title",
    accessorFn: (r) => `${r.title} ${r.rampRequestId}`,
    header: "Request",
    cell: ({ row }) => (
      <span className="flex flex-col">
        {row.original.title}
        <span className="text-xs font-normal text-muted-foreground">
          {row.original.rampRequestId}
        </span>
      </span>
    ),
  },
  {
    id: "amount",
    accessorKey: "amountCents",
    header: "Amount",
    meta: { align: "right" },
    cell: ({ row }) => (
      <span className="font-medium">
        {formatCents(row.original.amountCents, row.original.currency)}
      </span>
    ),
    filterFn: (row, _id, value: string) => inBand(AMOUNT_BANDS, value, row.original.amountCents),
  },
  { accessorKey: "requesterEmail", header: "Requester" },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <ApprovalBadge status={row.original.status} />,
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
  {
    accessorKey: "sent",
    header: "Sent to Ramp",
    enableGlobalFilter: false,
    cell: ({ row }) =>
      row.original.sent === "yes" ? (
        <span className="inline-flex items-center gap-1 text-success">
          <CircleCheck className="size-4" />
          Sent
        </span>
      ) : row.original.sent === "no" ? (
        <span className="inline-flex items-center gap-1 text-destructive">
          <CircleAlert className="size-4" />
          Failed
        </span>
      ) : (
        <span className="text-muted-foreground">Not yet</span>
      ),
  },
  {
    id: "age",
    accessorKey: "ageDays",
    header: "Received",
    meta: { align: "right" },
    enableGlobalFilter: false,
    cell: ({ row }) => (
      <span className="text-muted-foreground">{formatAge(row.original.ageDays)}</span>
    ),
    filterFn: (row, _id, value: string) => inBand(AGE_BANDS, value, row.original.ageDays),
  },
];

const filters = [
  {
    columnId: "status",
    label: "Status",
    options: [
      { label: "Pending", value: "pending" },
      { label: "Approved", value: "approved" },
      { label: "Rejected", value: "rejected" },
    ],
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
