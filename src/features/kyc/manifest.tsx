import { defineFeature } from "@/platform/features/types";
import { addNoteAction, decideCaseAction, openCaseAction } from "./actions";
import { KycCasePage } from "./components/KycCasePage";
import { KycQueuePage } from "./components/KycQueuePage";
import { NewKycCasePage } from "./components/NewKycCasePage";
import { mcpTools } from "./mcp";
import { permissions } from "./permissions";
import { countWaitingCases } from "./queries";
import * as schema from "./schema";

export const kycFeature = defineFeature({
  id: "kyc",
  name: "KYC review",
  description:
    "Review customer identity checks. 1 approver for low and medium risk, 2 approvers for high risk.",
  nav: [
    { label: "KYC review", href: "/apps/kyc", icon: "shield-check", permission: permissions.read },
  ],
  permissions: Object.values(permissions),
  pages: [
    {
      path: "",
      title: "KYC review queue",
      permission: permissions.read,
      render: (ctx) => <KycQueuePage {...ctx} />,
    },
    {
      path: "new",
      title: "New KYC case",
      permission: permissions.create,
      render: () => <NewKycCasePage />,
    },
    {
      path: ":id",
      title: "KYC case",
      permission: permissions.read,
      render: (ctx) => <KycCasePage {...ctx} />,
    },
  ],
  schema,
  actions: { openCaseAction, decideCaseAction, addNoteAction },
  mcpTools,
  webhooks: [],
  waitingCount: countWaitingCases,
});
