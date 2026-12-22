import { definePermission } from "@/platform/rbac";

export const permissions = {
  read: definePermission({
    id: "__id__.read",
    description: "View __Title__ items",
    roles: ["requester", "approver", "admin"],
  }),
  create: definePermission({
    id: "__id__.create",
    description: "Create __Title__ items",
    roles: ["requester", "admin"],
  }),
};
