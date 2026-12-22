import { describe, expect, test } from "bun:test";
import { checkImport } from "./boundaries-rules";

describe("import boundaries", () => {
  const ok = (from: string, spec: string) => expect(checkImport(from, spec)).toBeNull();
  const bad = (from: string, spec: string) => expect(checkImport(from, spec)).not.toBeNull();

  test("features", () => {
    ok("src/features/refunds/actions.ts", "@/platform/audit");
    ok("src/features/refunds/actions.ts", "@/components/DataTable");
    ok("src/features/refunds/actions.ts", "@/integrations/ramp/client");
    ok("src/features/refunds/actions.ts", "./schema");
    ok("src/features/refunds/components/Queue.tsx", "../queries");
    ok("src/features/refunds/actions.ts", "drizzle-orm");
    bad("src/features/refunds/actions.ts", "@/features/hr/schema");
    bad("src/features/refunds/actions.ts", "../hr/schema");
    bad("src/features/refunds/actions.ts", "@/app/layout");
  });

  test("integrations", () => {
    ok("src/integrations/ramp/client.ts", "@/platform/integrations");
    bad("src/integrations/ramp/client.ts", "@/features/refunds/schema");
    bad("src/integrations/ramp/client.ts", "@/components/DataTable");
    bad("src/integrations/ramp/client.ts", "@/integrations/slack/client");
  });

  test("platform and components", () => {
    bad("src/platform/audit.ts", "@/features/refunds/schema");
    bad("src/platform/audit.ts", "@/integrations/ramp");
    bad("src/platform/audit.ts", "@/components/DataTable");
    bad("src/components/DataTable.tsx", "@/features/refunds/schema");
  });

  test("registries and app can import features", () => {
    ok("src/features/index.ts", "./refunds/manifest");
    ok("src/app/apps/[feature]/page.tsx", "@/features");
  });
});
