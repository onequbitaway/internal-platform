import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { NavIcon } from "@/components/NavIcon";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import type { Actor } from "@/platform/auth/actor";
import { requireActorOrRedirect } from "@/platform/auth/session";
import type { FeatureManifest } from "@/platform/features/types";
import { registry } from "../registry";

async function waiting(f: FeatureManifest, actor: Actor): Promise<number | null> {
  if (!f.waitingCount) return null;
  try {
    return await f.waitingCount(actor);
  } catch (error) {
    console.error(`waitingCount failed for ${f.id}`, error);
    return null;
  }
}

export default async function Home() {
  const actor = await requireActorOrRedirect();
  const nav = registry.navFor(actor);
  const apps = registry.features.filter((f) => nav.some((n) => n.feature === f.id));
  const counts = await Promise.all(apps.map((f) => waiting(f, actor)));
  const total = counts.reduce<number>((sum, c) => sum + (c ?? 0), 0);
  const firstName = actor.name.split(/\s+/)[0] ?? actor.name;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description={
          !counts.some((c) => c != null)
            ? "Open an app to start."
            : total === 0
              ? "Nothing waits for your decision."
              : `${total} ${total === 1 ? "item waits" : "items wait"} for your decision.`
        }
      />
      {apps.length === 0 && (
        <p className="text-muted-foreground">You do not have access to an app.</p>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {apps.map((f, i) => {
          const count = counts[i];
          return (
            <Link
              key={f.id}
              href={f.nav[0]?.href ?? `/apps/${f.id}`}
              className="group flex flex-col rounded-xl border bg-card p-5 transition hover:border-foreground/25 hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="grid size-10 place-items-center rounded-lg bg-muted text-foreground">
                  <NavIcon name={f.nav[0]?.icon} className="size-5" />
                </span>
                {count != null &&
                  (count > 0 ? (
                    <StatusBadge tone="warning" data-testid={`waiting-${f.id}`}>
                      {count} waiting for you
                    </StatusBadge>
                  ) : (
                    <StatusBadge tone="neutral" dot={false} data-testid={`waiting-${f.id}`}>
                      Nothing waiting
                    </StatusBadge>
                  ))}
              </div>
              <h2 className="mt-4 font-semibold">{f.name}</h2>
              <p className="mt-1 line-clamp-2 flex-1 text-sm text-muted-foreground">
                {f.description}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-foreground">
                Open
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
