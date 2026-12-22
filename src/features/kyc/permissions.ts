import { definePermission } from "@/platform/rbac";

export const permissions = {
  read: definePermission({
    id: "kyc.read",
    description: "View KYC cases",
    roles: ["requester", "approver", "admin"],
  }),
  create: definePermission({
    id: "kyc.create",
    description: "Open KYC cases and answer requests for information",
    roles: ["requester", "admin"],
  }),
  note: definePermission({
    id: "kyc.note",
    description: "Add notes to KYC cases",
    roles: ["requester", "approver", "admin"],
  }),
  requestInfo: definePermission({
    id: "kyc.request_info",
    description: "Send a KYC case back to the submitter for more information",
    roles: ["approver", "admin"],
  }),
  approve: definePermission({
    id: "kyc.approve",
    description: "Approve KYC cases",
    roles: ["approver", "admin"],
    humanOnly: true,
  }),
  reject: definePermission({
    id: "kyc.reject",
    description: "Reject KYC cases",
    roles: ["approver", "admin"],
    humanOnly: true,
  }),
};
