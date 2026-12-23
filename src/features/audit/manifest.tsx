import { defineFeature } from "@/platform/features/types";
import { AuditPage } from "./components/AuditPage";
import { permissions } from "./permissions";

export const auditFeature = defineFeature({
  id: "audit",
  name: "Audit log",
  description: "Read the append-only audit log for all apps. Admins only.",
  nav: [{ label: "Audit log", href: "/apps/audit", icon: "scroll", permission: permissions.read }],
  permissions: Object.values(permissions),
  pages: [
    {
      path: "",
      title: "Audit log",
      permission: permissions.read,
      render: (ctx) => <AuditPage {...ctx} />,
    },
  ],
  schema: {},
  actions: {},
  mcpTools: [],
  webhooks: [],
});
