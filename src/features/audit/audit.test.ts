import { describe, expect, test } from "bun:test";
import { createFeatureRegistry } from "@/platform/features/registry";
import { auditFeature } from "./manifest";

describe("audit manifest", () => {
  test("registers, and only admins can read", () => {
    expect(() => createFeatureRegistry([auditFeature])).not.toThrow();
    expect(auditFeature.permissions.every((p) => p.roles.join() === "admin")).toBe(true);
  });
});
