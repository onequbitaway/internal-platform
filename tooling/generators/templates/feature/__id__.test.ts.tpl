import { describe, expect, test } from "bun:test";
import { createFeatureRegistry } from "@/platform/features/registry";
import { __camel__Feature } from "./manifest";

describe("__id__ manifest", () => {
  test("registers with valid permission and tool names", () => {
    expect(() => createFeatureRegistry([__camel__Feature])).not.toThrow();
  });
});
