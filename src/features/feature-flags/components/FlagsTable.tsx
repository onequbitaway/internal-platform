"use client";

import { type ColumnDef, DataTable } from "@/components/DataTable";
import { Badge } from "@/components/ui/badge";
import { type Environment, type FlagState, STATE_BANDS, stateBand } from "../policy";
import { ValueBadge } from "./ValueBadge";

export interface FlagRow {
  key: string;
  description: string;
  owner: string;
  development: FlagState;
  staging: FlagState;
  production: FlagState;
  pending: "yes" | "no";
}

function envColumn(env: Environment, header: string): ColumnDef<FlagRow, unknown> {
  return {
    id: env,
    header,
    accessorFn: (r) => stateBand(r[env]),
    cell: ({ row }) => <ValueBadge value={row.original[env]} />,
    enableGlobalFilter: false,
    filterFn: "equalsString",
  };
}

const columns: ColumnDef<FlagRow, unknown>[] = [
  { accessorKey: "key", header: "Key", cell: ({ row }) => <code>{row.original.key}</code> },
  {
    accessorKey: "description",
    header: "Description",
    cell: ({ row }) => (
      <span className="line-clamp-1 max-w-md whitespace-normal text-muted-foreground">
        {row.original.description}
      </span>
    ),
  },
  { accessorKey: "owner", header: "Owner" },
  envColumn("development", "Development"),
  envColumn("staging", "Staging"),
  envColumn("production", "Production"),
  {
    accessorKey: "pending",
    header: "Production change",
    enableGlobalFilter: false,
    filterFn: "equalsString",
    cell: ({ row }) =>
      row.original.pending === "yes" ? <Badge variant="secondary">pending</Badge> : null,
  },
];

const filters = [
  { columnId: "development", label: "Development", options: STATE_BANDS },
  { columnId: "staging", label: "Staging", options: STATE_BANDS },
  { columnId: "production", label: "Production", options: STATE_BANDS },
  {
    columnId: "pending",
    label: "Change request",
    options: [
      { value: "yes", label: "Pending" },
      { value: "no", label: "None" },
    ],
  },
];

export function FlagsTable({ rows }: { rows: FlagRow[] }) {
  return (
    <DataTable
      data={rows}
      columns={columns}
      filters={filters}
      rowHref={(r) => `/apps/feature-flags/${encodeURIComponent(r.key)}`}
      searchPlaceholder="Search key, description or owner"
    />
  );
}
