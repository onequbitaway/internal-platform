"use client";

import { ApprovalBadge } from "@/components/ApprovalBadge";
import { type ColumnDef, DataTable } from "@/components/DataTable";
import type { ApprovalStatus } from "@/platform/approvals/types";
import { AGE_BANDS, AMOUNT_BANDS, formatCents, inBand } from "../policy";

export interface RefundRow {
  id: string;
  customerName: string;
  paymentReference: string;
  amountCents: number;
  currency: string;
  status: ApprovalStatus;
  approvals: string;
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
    cell: ({ row }) => formatCents(row.original.amountCents, row.original.currency),
    filterFn: (row, _id, value: string) => inBand(AMOUNT_BANDS, value, row.original.amountCents),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <ApprovalBadge status={row.original.status} />,
    filterFn: "equalsString",
  },
  { accessorKey: "approvals", header: "Approvals", enableGlobalFilter: false },
  { accessorKey: "requestedByName", header: "Requested by" },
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
    options: ["pending", "approved", "rejected", "cancelled"].map((s) => ({ label: s, value: s })),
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
