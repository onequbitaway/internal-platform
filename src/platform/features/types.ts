import type { ReactNode } from "react";
import type { Actor } from "@/platform/auth/actor";
import type { WebhookSubscription } from "@/platform/integrations/webhooks";
import type { McpTool } from "@/platform/mcp/types";
import type { Permission } from "@/platform/rbac";

export interface NavEntry {
  label: string;
  /** Path under /apps/<feature id>, for example "/apps/refunds". */
  href: string;
  permission: Permission;
}

export interface PageContext {
  actor: Actor;
  params: Record<string, string>;
  searchParams: Record<string, string | string[] | undefined>;
}

export interface FeaturePage {
  /** Path relative to /apps/<feature id>. "" is the index. ":name" is a parameter. Example: ":id". */
  path: string;
  title: string;
  permission: Permission;
  render(ctx: PageContext): ReactNode | Promise<ReactNode>;
}

/** The one export of a feature. The shell builds nav, routes, MCP tools and webhook routing from it. */
export interface FeatureManifest {
  /** Lowercase ID. It is also the URL segment and the permission prefix. */
  id: string;
  name: string;
  description: string;
  nav: readonly NavEntry[];
  permissions: readonly Permission[];
  pages: readonly FeaturePage[];
  /** Drizzle tables. drizzle-kit reads them from src/features/<id>/schema.ts. */
  schema: Record<string, unknown>;
  /** Server actions. They must call requirePermission and withAudit. */
  actions: Record<string, (...args: never[]) => Promise<unknown>>;
  mcpTools: readonly McpTool[];
  webhooks: readonly WebhookSubscription[];
}

export function defineFeature(manifest: FeatureManifest): FeatureManifest {
  return manifest;
}
