import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { type ColumnDef, DataTable } from "./DataTable";

interface Row {
  name: string;
  status: string;
}

const columns: ColumnDef<Row, unknown>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "status", header: "Status", filterFn: "equalsString" },
];

describe("DataTable", () => {
  // Regression: a filter change before hydration showed the new value but did not filter the rows.
  test("the server HTML disables the search and the filters until hydration", () => {
    const html = renderToString(
      <DataTable
        data={[{ name: "a", status: "pending" }]}
        columns={columns}
        filters={[{ columnId: "status", label: "Status", options: [{ label: "x", value: "x" }] }]}
      />,
    );
    expect(html).toMatch(/<input[^>]*disabled=""/);
    expect(html).toMatch(/<select[^>]*disabled=""/);
  });

  test("the row count uses the singular for one row", () => {
    const html = renderToString(
      <DataTable data={[{ name: "a", status: "pending" }]} columns={columns} />,
    );
    expect(html).toContain("1<!-- --> <!-- -->row<");
  });
});
