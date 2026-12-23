import { defineFeature } from "@/platform/features/types";
import { createRefundAction, decideRefundAction } from "./actions";
import { NewRefundPage } from "./components/NewRefundPage";
import { RefundDetailPage } from "./components/RefundDetailPage";
import { RefundsPage } from "./components/RefundsPage";
import { mcpTools } from "./mcp";
import { permissions } from "./permissions";
import { countWaitingRefunds } from "./queries";
import * as schema from "./schema";

export const refundsFeature = defineFeature({
  id: "refunds",
  name: "Refunds",
  description:
    "Request customer refunds and approve them. 1 approver below $5,000, 2 approvers at $5,000 and above.",
  nav: [{ label: "Refunds", href: "/apps/refunds", icon: "receipt", permission: permissions.read }],
  permissions: Object.values(permissions),
  pages: [
    {
      path: "",
      title: "Refunds",
      permission: permissions.read,
      render: (ctx) => <RefundsPage {...ctx} />,
    },
    {
      path: "new",
      title: "New refund request",
      permission: permissions.create,
      render: () => <NewRefundPage />,
    },
    {
      path: ":id",
      title: "Refund request",
      permission: permissions.read,
      render: (ctx) => <RefundDetailPage {...ctx} />,
    },
  ],
  schema,
  actions: { createRefundAction, decideRefundAction },
  mcpTools,
  webhooks: [],
  waitingCount: countWaitingRefunds,
});
