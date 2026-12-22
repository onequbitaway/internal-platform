import { EXTERNAL_APPROVAL_REQUESTED } from "@/integrations/ramp";
import { defineFeature } from "@/platform/features/types";
import { decideCardAction } from "./actions";
import { CardRequestDetailPage } from "./components/CardRequestDetailPage";
import { CardRequestsPage } from "./components/CardRequestsPage";
import { mcpTools } from "./mcp";
import { permissions } from "./permissions";
import { countWaitingCardRequests } from "./queries";
import * as schema from "./schema";
import { handleApprovalRequested } from "./service";

export const rampApprovalsFeature = defineFeature({
  id: "ramp-approvals",
  name: "Ramp card approvals",
  description:
    "Approve Ramp card spend requests. 1 approver below $2,500, 2 approvers at $2,500 and above. The decision goes back to Ramp.",
  nav: [
    {
      label: "Card approvals",
      href: "/apps/ramp-approvals",
      icon: "credit-card",
      permission: permissions.read,
    },
  ],
  permissions: Object.values(permissions),
  pages: [
    {
      path: "",
      title: "Card approvals",
      permission: permissions.read,
      render: (ctx) => <CardRequestsPage {...ctx} />,
    },
    {
      path: ":id",
      title: "Card spend request",
      permission: permissions.read,
      render: (ctx) => <CardRequestDetailPage {...ctx} />,
    },
  ],
  schema,
  actions: { decideCardAction },
  mcpTools,
  webhooks: [
    { integration: "ramp", event: EXTERNAL_APPROVAL_REQUESTED, handle: handleApprovalRequested },
  ],
  waitingCount: countWaitingCardRequests,
});
