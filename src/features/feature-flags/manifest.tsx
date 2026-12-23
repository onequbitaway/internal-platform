import { defineFeature } from "@/platform/features/types";
import {
  createFlagAction,
  decideChangeAction,
  requestChangeAction,
  setValueAction,
} from "./actions";
import { FlagDetailPage } from "./components/FlagDetailPage";
import { FlagsPage } from "./components/FlagsPage";
import { NewFlagPage } from "./components/NewFlagPage";
import { mcpTools } from "./mcp";
import { permissions } from "./permissions";
import { countWaitingChanges } from "./queries";
import * as schema from "./schema";

export const featureFlagsFeature = defineFeature({
  id: "feature-flags",
  name: "Feature flags",
  description:
    "Change feature flags for each environment. A production change needs approval from a different person.",
  nav: [
    {
      label: "Feature flags",
      href: "/apps/feature-flags",
      icon: "flag",
      permission: permissions.read,
    },
  ],
  permissions: Object.values(permissions),
  pages: [
    {
      path: "",
      title: "Feature flags",
      permission: permissions.read,
      render: (ctx) => <FlagsPage {...ctx} />,
    },
    {
      path: "new",
      title: "New feature flag",
      permission: permissions.create,
      render: () => <NewFlagPage />,
    },
    {
      path: ":key",
      title: "Feature flag",
      permission: permissions.read,
      render: (ctx) => <FlagDetailPage {...ctx} />,
    },
  ],
  schema,
  actions: { createFlagAction, setValueAction, requestChangeAction, decideChangeAction },
  mcpTools,
  webhooks: [],
  waitingCount: countWaitingChanges,
});
