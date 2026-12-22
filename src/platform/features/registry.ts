import type { Actor } from "@/platform/auth/actor";
import type { WebhookSubscription } from "@/platform/integrations/webhooks";
import type { McpTool } from "@/platform/mcp/types";
import { can } from "@/platform/rbac";
import type { FeatureManifest, FeaturePage, NavEntry } from "./types";

export interface FeatureRegistry {
  features: readonly FeatureManifest[];
  get(id: string): FeatureManifest | undefined;
  navFor(actor: Actor): (NavEntry & { feature: string })[];
  matchPage(
    featureId: string,
    slug: readonly string[],
  ): { page: FeaturePage; params: Record<string, string> } | null;
  mcpTools(): McpTool[];
  webhooks(): WebhookSubscription[];
}

function match(pattern: string, slug: readonly string[]): Record<string, string> | null {
  const parts = pattern.split("/").filter(Boolean);
  if (parts.length !== slug.length) return null;
  const params: Record<string, string> = {};
  for (const [i, part] of parts.entries()) {
    const value = slug[i] ?? "";
    if (part.startsWith(":")) params[part.slice(1)] = decodeURIComponent(value);
    else if (part !== value) return null;
  }
  return params;
}

export function createFeatureRegistry(features: readonly FeatureManifest[]): FeatureRegistry {
  const byId = new Map<string, FeatureManifest>();
  const tools = new Map<string, McpTool>();
  for (const f of features) {
    if (byId.has(f.id)) throw new Error(`Duplicate feature id: ${f.id}`);
    byId.set(f.id, f);
    for (const p of f.permissions) {
      if (!p.id.startsWith(`${f.id}.`))
        throw new Error(`Permission ${p.id} must start with "${f.id}."`);
    }
    for (const t of f.mcpTools) {
      if (!t.name.startsWith(`${f.id}.`))
        throw new Error(`MCP tool ${t.name} must start with "${f.id}."`);
      if (tools.has(t.name)) throw new Error(`Duplicate MCP tool: ${t.name}`);
      tools.set(t.name, t);
    }
  }

  return {
    features,
    get: (id) => byId.get(id),
    navFor: (actor) =>
      features.flatMap((f) =>
        f.nav.filter((n) => can(actor, n.permission)).map((n) => ({ ...n, feature: f.id })),
      ),
    matchPage: (featureId, slug) => {
      const f = byId.get(featureId);
      if (!f) return null;
      // Static paths win over parameter paths.
      const pages = [...f.pages].sort(
        (a, b) => Number(a.path.includes(":")) - Number(b.path.includes(":")),
      );
      for (const page of pages) {
        const params = match(page.path, slug);
        if (params) return { page, params };
      }
      return null;
    },
    mcpTools: () => [...tools.values()],
    webhooks: () => features.flatMap((f) => f.webhooks),
  };
}
