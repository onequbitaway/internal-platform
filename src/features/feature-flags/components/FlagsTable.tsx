"use client";

import { type ColumnDef, DataTable } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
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
  {
    id: "key",
    accessorFn: (r) => `${r.key} ${r.description}`,
    header: "Flag",
    sortingFn: (a, b) => a.original.key.localeCompare(b.original.key),
    cell: ({ row }) => (
      <span className="flex max-w-md flex-col">
        <code className="font-mono text-[13px]">{row.original.key}</code>
        <span className="line-clamp-1 text-xs font-normal whitespace-normal text-muted-foreground">
          {row.original.description}
        </span>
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
      row.original.pending === "yes" ? (
        <StatusBadge tone="warning">Waits for approval</StatusBadge>
      ) : (
        <span className="text-muted-foreground">None</span>
      ),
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
