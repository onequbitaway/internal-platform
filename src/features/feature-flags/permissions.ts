import { definePermission } from "@/platform/rbac";

export const permissions = {
  read: definePermission({
    id: "feature-flags.read",
    description: "View feature flags and their change history",
    roles: ["requester", "approver", "admin"],
  }),
  create: definePermission({
    id: "feature-flags.create",
    description: "Create feature flags",
    roles: ["admin"],
  }),
  update: definePermission({
    id: "feature-flags.update",
    description: "Change a flag in development or staging",
    roles: ["approver", "admin"],
  }),
  requestChange: definePermission({
    id: "feature-flags.request_change",
    description: "Request a change to a flag in production",
    roles: ["requester", "approver", "admin"],
  }),
  approve: definePermission({
    id: "feature-flags.approve",
    description: "Approve a production change request",
    roles: ["approver", "admin"],
    humanOnly: true,
  }),
  reject: definePermission({
    id: "feature-flags.reject",
    description: "Reject a production change request",
    roles: ["approver", "admin"],
    humanOnly: true,
  }),
};
