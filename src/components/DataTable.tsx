"use client";

import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type RowData,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { cn } from "cn";
import { ArrowDown, ArrowUp, ChevronDown, ChevronsUpDown, Inbox, Search, X } from "lucide-react";
import Link from "next/link";
import { type MouseEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useHydrated } from "./useHydrated";

export type { ColumnDef } from "@tanstack/react-table";

declare module "@tanstack/react-table" {
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Use "right" for amounts and counts. */
    align?: "left" | "right";
  }
}

export interface DataTableFilter {
  columnId: string;
  label: string;
  options: readonly { label: string; value: string }[];
}

const INTERACTIVE = "a, button, input, select, textarea, summary, label";

/**
 * Generic queue table: text search, select filters, sorting and an optional row link.
 * The controls stay disabled until hydration, so that an early input is not lost.
 */
export function DataTable<T>({
  data,
  columns,
  filters = [],
  rowHref,
  searchPlaceholder = "Search",
}: {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  filters?: readonly DataTableFilter[];
  rowHref?: (row: T) => string;
  searchPlaceholder?: string;
}) {
  const hydrated = useHydrated();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState<{ id: string; value: unknown }[]>([]);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter, columnFilters },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const rows = table.getRowModel().rows;
  const filtered = globalFilter !== "" || columnFilters.length > 0;
  const clear = () => {
    setGlobalFilter("");
    setColumnFilters([]);
  };
  const openRow = (e: MouseEvent<HTMLTableRowElement>) => {
    if ((e.target as HTMLElement).closest(INTERACTIVE)) return;
    e.currentTarget.querySelector<HTMLAnchorElement>("a[data-row-link]")?.click();
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="bg-background pl-8"
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            value={globalFilter}
            disabled={!hydrated}
            onChange={(e) => setGlobalFilter(e.target.value)}
          />
        </div>
        {filters.map((f) => {
          const value = (table.getColumn(f.columnId)?.getFilterValue() as string | undefined) ?? "";
          return (
            <label
              key={f.columnId}
              className="flex items-center gap-1.5 text-sm text-muted-foreground"
            >
              {f.label}
              <span className="relative">
                <select
                  className={cn(
                    "h-8 appearance-none rounded-lg border border-input bg-background pr-7 pl-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50",
                    value && "border-primary/50 bg-primary/5 text-primary",
                  )}
                  value={value}
                  disabled={!hydrated}
                  onChange={(e) =>
                    table.getColumn(f.columnId)?.setFilterValue(e.target.value || undefined)
                  }
                >
                  <option value="">All</option>
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              </span>
            </label>
          );
        })}
        {filtered && (
          <Button variant="ghost" size="sm" onClick={clear}>
            <X />
            Clear
          </Button>
        )}
        <span className="ml-auto text-sm text-muted-foreground tabular-nums">
          {filtered ? `${rows.length} of ${data.length}` : rows.length}{" "}
          {(filtered ? data.length : rows.length) === 1 ? "row" : "rows"}
        </span>
      </div>
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader className="bg-muted/50">
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id} className="hover:bg-transparent">
                {hg.headers.map((h) => {
                  const sorted = h.column.getIsSorted();
                  const right = h.column.columnDef.meta?.align === "right";
                  const SortIcon =
                    sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ChevronsUpDown;
                  return (
                    <TableHead
                      key={h.id}
                      aria-sort={
                        sorted === "asc"
                          ? "ascending"
                          : sorted === "desc"
                            ? "descending"
                            : undefined
                      }
                      className={cn(
                        "h-10 px-4 text-xs font-medium tracking-wide text-muted-foreground uppercase",
                        right && "text-right",
                      )}
                    >
                      {h.column.getCanSort() ? (
                        <button
                          type="button"
                          onClick={h.column.getToggleSortingHandler()}
                          className={cn(
                            "inline-flex items-center gap-1 uppercase hover:text-foreground",
                            right && "flex-row-reverse",
                          )}
                        >
                          {flexRender(h.column.columnDef.header, h.getContext())}
                          <SortIcon className={cn("size-3", !sorted && "opacity-40")} />
                        </button>
                      ) : (
                        flexRender(h.column.columnDef.header, h.getContext())
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.id}
                onClick={rowHref ? openRow : undefined}
                className={rowHref ? "cursor-pointer" : undefined}
              >
                {row.getVisibleCells().map((cell, i) => {
                  const content = flexRender(cell.column.columnDef.cell, cell.getContext());
                  return (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        "px-4 py-3",
                        cell.column.columnDef.meta?.align === "right" && "text-right tabular-nums",
                      )}
                    >
                      {i === 0 && rowHref ? (
                        <Link
                          data-row-link
                          className="font-medium text-foreground hover:text-primary hover:underline"
                          href={rowHref(row.original)}
                        >
                          {content}
                        </Link>
                      ) : (
                        content
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length} className="py-12">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
                      <Inbox className="size-5" />
                    </span>
                    <p className="font-medium">
                      {filtered ? "No rows match the filters" : "Nothing here yet"}
                    </p>
                    {filtered && (
                      <Button variant="outline" size="sm" onClick={clear}>
                        Clear the filters
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
