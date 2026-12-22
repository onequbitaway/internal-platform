import { desc } from "drizzle-orm";
import type { Actor } from "@/platform/auth/actor";
import { getDb } from "@/platform/db/client";
import { requirePermission } from "@/platform/rbac";
import { permissions } from "./permissions";
import { __camel__Items } from "./schema";

export async function list__Pascal__Items(actor: Actor) {
  requirePermission(actor, permissions.read);
  return getDb().select().from(__camel__Items).orderBy(desc(__camel__Items.createdAt)).limit(500);
}
