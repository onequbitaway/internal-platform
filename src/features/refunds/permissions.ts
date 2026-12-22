import { definePermission } from "@/platform/rbac";

export const permissions = {
  read: definePermission({
    id: "refunds.read",
    description: "View refund requests",
    roles: ["requester", "approver", "admin"],
  }),
  create: definePermission({
    id: "refunds.create",
    description: "Create refund requests",
    roles: ["requester", "admin"],
  }),
  approve: definePermission({
    id: "refunds.approve",
    description: "Approve refund requests",
    roles: ["approver", "admin"],
    humanOnly: true,
  }),
  reject: definePermission({
    id: "refunds.reject",
    description: "Reject refund requests",
    roles: ["approver", "admin"],
    humanOnly: true,
  }),
};
