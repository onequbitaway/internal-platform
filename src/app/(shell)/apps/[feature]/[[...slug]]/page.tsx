import { notFound } from "next/navigation";
import { requireActorOrRedirect } from "@/platform/auth/session";
import { can } from "@/platform/rbac";
import { registry } from "../../../../registry";

export default async function FeaturePage({
  params,
  searchParams,
}: {
  params: Promise<{ feature: string; slug?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { feature, slug = [] } = await params;
  const matched = registry.matchPage(feature, slug);
  if (!matched) notFound();
  const actor = await requireActorOrRedirect();
  if (!can(actor, matched.page.permission)) {
    return <p className="text-muted-foreground">You do not have permission to open this page.</p>;
  }
  return matched.page.render({ actor, params: matched.params, searchParams: await searchParams });
}
