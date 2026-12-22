import { describe, expect, test } from "bun:test";
import { checkEvidence, hasDiagram, hasScreenshot } from "./pr-evidence-rules";

const IMAGE = "![Refund queue](https://example.com/queue.png)";
const DIAGRAM = "```mermaid\nflowchart LR\n  a --> b\n```";

describe("PR evidence", () => {
  test("a frontend change needs a screenshot", () => {
    const files = ["src/features/refunds/components/RefundsTable.tsx"];
    expect(checkEvidence(files, "No image")).toHaveLength(1);
    expect(checkEvidence(files, IMAGE)).toEqual([]);
    expect(checkEvidence(files, '<img width="800" src="https://example.com/a.png">')).toEqual([]);
  });

  test("a routing change needs a diagram", () => {
    for (const f of [
      "src/app/api/mcp/route.ts",
      "src/proxy.ts",
      "src/features/index.ts",
      "src/features/refunds/manifest.ts",
      "src/integrations/ramp/webhook.ts",
      "infra/terraform/alb.tf",
      "docker-compose.yml",
    ]) {
      expect(checkEvidence([f], "No diagram")).toHaveLength(1);
      expect(checkEvidence([f], DIAGRAM)).toEqual([]);
    }
  });

  test("a change that needs both evidence types fails for each missing one", () => {
    const files = ["src/app/(shell)/layout.tsx", "src/app/registry.ts"];
    expect(checkEvidence(files, "")).toHaveLength(2);
    expect(checkEvidence(files, IMAGE)).toHaveLength(1);
    expect(checkEvidence(files, `${IMAGE}\n\n${DIAGRAM}`)).toEqual([]);
  });

  test("tests, tooling, docs and services need no evidence", () => {
    const files = [
      "src/features/refunds/refunds.test.ts",
      "src/features/refunds/service.ts",
      "tooling/generators/new.ts",
      "README.md",
      "infra/terraform/rds.tf",
    ];
    expect(checkEvidence(files, "")).toEqual([]);
  });

  test("a mermaid word in text is not a diagram", () => {
    expect(hasDiagram("We use mermaid diagrams.")).toBe(false);
    expect(hasDiagram("~~~mermaid\nflowchart LR\n~~~")).toBe(true);
    expect(hasScreenshot("[a link](https://example.com)")).toBe(false);
  });

  test("evidence in an HTML comment or an empty diagram does not count", () => {
    expect(hasScreenshot(`<!-- ${IMAGE} -->`)).toBe(false);
    expect(hasDiagram(`<!--\n${DIAGRAM}\n-->`)).toBe(false);
    expect(hasDiagram("```mermaid\n\n```")).toBe(false);
  });

  test("an image with a title and a four-backtick diagram count", () => {
    expect(hasScreenshot('![Queue](https://example.com/q.png "The queue")')).toBe(true);
    expect(hasDiagram("````mermaid\nflowchart LR\n  a --> b\n````")).toBe(true);
  });
});
