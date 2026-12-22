import { definePermission } from "@/platform/rbac";

export const permissions = {
  read: definePermission({ id: "audit.read", description: "View the audit log", roles: ["admin"] }),
};
