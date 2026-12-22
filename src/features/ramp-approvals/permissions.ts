import { definePermission } from "@/platform/rbac";

export const permissions = {
  read: definePermission({
    id: "ramp-approvals.read",
    description: "View Ramp card spend requests",
    roles: ["requester", "approver", "admin"],
  }),
  create: definePermission({
    id: "ramp-approvals.create",
    description: "Create Ramp card spend requests from Ramp webhook events",
    roles: ["admin"],
  }),
  approve: definePermission({
    id: "ramp-approvals.approve",
    description: "Approve Ramp card spend requests",
    roles: ["approver", "admin"],
    humanOnly: true,
  }),
  reject: definePermission({
    id: "ramp-approvals.reject",
    description: "Reject Ramp card spend requests",
    roles: ["approver", "admin"],
    humanOnly: true,
  }),
};
