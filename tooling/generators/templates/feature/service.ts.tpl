import { z } from "zod";
import type { Actor } from "@/platform/auth/actor";
import { withAudit } from "@/platform/audit";
import { requirePermission } from "@/platform/rbac";
import { permissions } from "./permissions";
import { __camel__Items } from "./schema";

export const create__Pascal__Input = z.object({ title: z.string().min(1).max(200) });

// Shared by the server action (human) and the MCP tool (agent). One permission check, one audit row.
export async function create__Pascal__Item(actor: Actor, input: z.infer<typeof create__Pascal__Input>) {
  requirePermission(actor, permissions.create);
  const data = create__Pascal__Input.parse(input);
  return withAudit(actor, async (tx, audit) => {
    const [row] = await tx.insert(__camel__Items).values({ title: data.title, createdBy: actor.id }).returning();
    if (!row) throw new Error("Insert returned no row");
    await audit({ action: "__id__.item.created", entityType: "__id__.item", entityId: row.id, data });
    return row;
  });
}
