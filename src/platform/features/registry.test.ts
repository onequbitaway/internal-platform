import { describe, expect, test } from "bun:test";
import type { Actor } from "@/platform/auth/actor";
import { definePermission } from "@/platform/rbac";
import { createFeatureRegistry } from "./registry";
import { defineFeature } from "./types";

const read = definePermission({ id: "demo.read", description: "Read", roles: ["requester"] });
const demo = defineFeature({
  id: "demo",
  name: "Demo",
  description: "Demo",
  nav: [{ label: "Demo", href: "/apps/demo", permission: read }],
  permissions: [read],
  pages: [
    { path: "", title: "List", permission: read, render: () => "list" },
    { path: ":id", title: "Detail", permission: read, render: () => "detail" },
    { path: "new", title: "New", permission: read, render: () => "new" },
  ],
  schema: {},
  actions: {},
  mcpTools: [],
  webhooks: [],
});
const requester: Actor = { type: "human", id: "u", name: "U", roles: ["requester"] };

describe("feature registry", () => {
  const registry = createFeatureRegistry([demo]);

  test("matches pages, static before parameter", () => {
    expect(registry.matchPage("demo", [])?.page.title).toBe("List");
    expect(registry.matchPage("demo", ["new"])?.page.title).toBe("New");
    expect(registry.matchPage("demo", ["abc"])?.params).toEqual({ id: "abc" });
    expect(registry.matchPage("demo", ["a", "b"])).toBeNull();
    expect(registry.matchPage("other", [])).toBeNull();
  });

  test("builds nav from permissions", () => {
    expect(registry.navFor(requester)).toHaveLength(1);
    expect(registry.navFor({ ...requester, roles: [] })).toHaveLength(0);
  });

  test("rejects duplicate IDs and bad permission prefixes", () => {
    expect(() => createFeatureRegistry([demo, demo])).toThrow();
    const bad = definePermission({ id: "other.read", description: "x", roles: [] });
    expect(() => createFeatureRegistry([{ ...demo, permissions: [bad] }])).toThrow();
  });
});
