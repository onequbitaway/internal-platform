"use client";

import { ApprovalBadge } from "@/components/ApprovalBadge";
import { ApprovalProgress } from "@/components/ApprovalProgress";
import { type ColumnDef, DataTable } from "@/components/DataTable";
import { formatAge } from "@/components/format";
import type { ApprovalStatus } from "@/platform/approvals/types";
import { AGE_BANDS, AMOUNT_BANDS, formatCents, inBand } from "../policy";

export interface RefundRow {
  id: string;
  customerName: string;
  paymentReference: string;
  amountCents: number;
  currency: string;
  status: ApprovalStatus;
  approvalCount: number;
  requiredApprovals: number;
  requestedByName: string;
  ageDays: number;
}

const columns: ColumnDef<RefundRow, unknown>[] = [
  { accessorKey: "paymentReference", header: "Payment" },
  { accessorKey: "customerName", header: "Customer" },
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
  { accessorKey: "requestedByName", header: "Requested by" },
  {
    id: "age",
    accessorKey: "ageDays",
    header: "Requested",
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
      { label: "Cancelled", value: "cancelled" },
    ],
  },
  { columnId: "amount", label: "Amount", options: AMOUNT_BANDS },
  { columnId: "age", label: "Age", options: AGE_BANDS },
];

export function RefundsTable({ rows }: { rows: RefundRow[] }) {
  return (
    <DataTable
      data={rows}
      columns={columns}
      filters={filters}
      rowHref={(r) => `/apps/refunds/${r.id}`}
      searchPlaceholder="Search customer, payment or requester"
    />
  );
}
