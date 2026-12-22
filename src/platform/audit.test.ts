import { describe, expect, test } from "bun:test";
import type { Actor } from "@/platform/auth/actor";
import type { Db } from "@/platform/db/client";
import { createWithAudit, MissingAuditError } from "./audit";

const actor: Actor = { type: "agent", id: "a1", name: "Agent", roles: ["requester"] };

function fakeDb() {
  const inserted: unknown[] = [];
  const tx = { insert: () => ({ values: async (v: unknown) => void inserted.push(v) }) };
  const db = { transaction: async (fn: (t: unknown) => Promise<unknown>) => fn(tx) };
  return { db: db as unknown as Pick<Db, "transaction">, inserted };
}

describe("withAudit", () => {
  test("writes the audit row with the actor type", async () => {
    const { db, inserted } = fakeDb();
    const result = await createWithAudit(db)(actor, async (_tx, audit) => {
      await audit({ action: "x.created", entityType: "x", entityId: "1" });
      return 42;
    });
    expect(result).toBe(42);
    expect(inserted).toEqual([
      {
        actorType: "agent",
        actorId: "a1",
        actorName: "Agent",
        action: "x.created",
        entityType: "x",
        entityId: "1",
      },
    ]);
  });

  test("fails when the change writes no audit row", async () => {
    const { db } = fakeDb();
    expect(createWithAudit(db)(actor, async () => 1)).rejects.toBeInstanceOf(MissingAuditError);
  });
});
