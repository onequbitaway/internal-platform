import { describe, expect, test } from "bun:test";
import { mapEntraRoles } from "./roles";

describe("mapEntraRoles", () => {
  test("maps known Entra app roles", () => {
    expect(mapEntraRoles(["Platform.Approver", "Platform.Requester"])).toEqual([
      "requester",
      "approver",
    ]);
  });

  test("ignores unknown roles and bad input", () => {
    expect(mapEntraRoles(["Other.Role"])).toEqual([]);
    expect(mapEntraRoles(undefined)).toEqual([]);
    expect(mapEntraRoles("Platform.Admin")).toEqual(["admin"]);
  });
});
