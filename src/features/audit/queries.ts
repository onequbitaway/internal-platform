import { listAuditEntries } from "@/platform/audit";
import type { Actor } from "@/platform/auth/actor";
import { requirePermission } from "@/platform/rbac";
import { permissions } from "./permissions";

export async function listAudit(
  actor: Actor,
  filter: { entityType?: string; entityId?: string } = {},
) {
  requirePermission(actor, permissions.read);
  return listAuditEntries({ ...filter, limit: 500 });
}
