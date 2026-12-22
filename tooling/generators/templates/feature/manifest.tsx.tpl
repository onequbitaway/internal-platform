import { defineFeature } from "@/platform/features/types";
import { create__Pascal__ItemAction } from "./actions";
import { __Pascal__Page } from "./components/__Pascal__Page";
import { mcpTools } from "./mcp";
import { permissions } from "./permissions";
import * as schema from "./schema";

export const __camel__Feature = defineFeature({
  id: "__id__",
  name: "__Title__",
  description: "TODO: one sentence that tells what this app does.",
  nav: [{ label: "__Title__", href: "/apps/__id__", permission: permissions.read }],
  permissions: Object.values(permissions),
  pages: [{ path: "", title: "__Title__", permission: permissions.read, render: (ctx) => <__Pascal__Page {...ctx} /> }],
  schema,
  actions: { create__Pascal__ItemAction },
  mcpTools,
  webhooks: [],
});
