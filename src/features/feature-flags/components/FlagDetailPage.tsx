import { ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
import { ApprovalBadge } from "@/components/ApprovalBadge";
import { AuditTrail } from "@/components/AuditTrail";
import { DetailLayout, DetailList, Section } from "@/components/DetailLayout";
import { formatDateTime } from "@/components/format";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import type { PageContext } from "@/platform/features/types";
import { can } from "@/platform/rbac";
import { permissions } from "../permissions";
import { changeMode, ENVIRONMENTS, normalizeValue } from "../policy";
import { getFlag } from "../queries";
import { DecisionForm } from "./DecisionForm";
import { ValueBadge } from "./ValueBadge";
import { ValueForm } from "./ValueForm";

export async function FlagDetailPage({ actor, params }: PageContext) {
  const found = await getFlag(actor, params.key ?? "");
  if (!found) notFound();
  const { flag, values, requests, audit } = found;
  const pending = requests.find((r) => r.status === "pending");
  const decided = requests.filter((r) => r.status !== "pending");
  const canDecide = can(actor, permissions.approve) || can(actor, permissions.reject);
  const canEdit = (env: (typeof ENVIRONMENTS)[number]) =>
    changeMode(env) === "direct"
      ? can(actor, permissions.update)
      : !pending && can(actor, permissions.requestChange);

  return (
    <DetailLayout
      header={
        <PageHeader
          back={{ href: "/apps/feature-flags", label: "Feature flags" }}
          title={<span className="font-mono">{flag.key}</span>}
          description={flag.description}
          badges={pending && <StatusBadge tone="warning">Production change waits</StatusBadge>}
        />
      }
      aside={
        <>
          {pending && (
            <Section title="Pending production change" data-testid="pending-request">
              <div className="flex flex-col gap-4 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <ValueBadge
                    value={{
                      enabled: pending.fromEnabled,
                      rolloutPercent: pending.fromRolloutPercent,
                    }}
                  />
                  <ArrowRight className="size-4 text-muted-foreground" />
                  <ValueBadge
                    value={{ enabled: pending.toEnabled, rolloutPercent: pending.toRolloutPercent }}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{pending.requestedByName}</span>
                    {pending.requestedByType !== "human" && (
                      <StatusBadge tone="info">{pending.requestedByType}</StatusBadge>
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(pending.createdAt)}
                  </span>
                </div>
                <p className="rounded-lg bg-muted/60 p-2.5 break-words whitespace-pre-wrap">
                  {pending.reason}
                </p>
                {canDecide &&
                  (pending.requestedBy === actor.id ? (
                    <p className="rounded-lg bg-muted p-3 text-muted-foreground">
                      You made this request. A different approver must decide (maker-checker).
                    </p>
                  ) : (
                    <DecisionForm requestId={pending.id} flagKey={flag.key} />
                  ))}
              </div>
            </Section>
          )}
          <Section title="Flag">
            <DetailList
              items={[
                { label: "Owner", value: flag.owner, wide: true },
                { label: "Created by", value: flag.createdByName, wide: true },
                { label: "Created", value: formatDateTime(flag.createdAt), wide: true },
              ]}
            />
          </Section>
        </>
      }
    >
      <Section
        title="Environments"
        description="Development and staging changes apply at once. A production change needs approval from a different person."
      >
        <ul className="flex flex-col divide-y">
          {ENVIRONMENTS.map((env) => {
            const v = values.find((x) => x.environment === env);
            const value = normalizeValue(v ?? { enabled: false, rolloutPercent: null });
            return (
              <li
                key={env}
                className="grid gap-3 py-4 first:pt-0 last:pb-0 md:grid-cols-[12rem_minmax(0,1fr)]"
              >
                <div className="flex flex-col gap-1.5">
                  <span className="font-medium capitalize">{env}</span>
                  <ValueBadge value={value} className="self-start" />
                  <span className="text-xs text-muted-foreground">
                    {v ? `${v.updatedByName}, ${formatDateTime(v.updatedAt)}` : "No change yet"}
                  </span>
                </div>
                <div>
                  {canEdit(env) ? (
                    <ValueForm flagKey={flag.key} environment={env} value={value} />
                  ) : env === "production" && pending ? (
                    <span className="text-sm text-muted-foreground">
                      A change request waits for approval.
                    </span>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      You do not have permission to change this value.
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      {decided.length > 0 && (
        <Section title="Production change requests">
          <ul className="flex flex-col gap-3 text-sm">
            {decided.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-2">
                <ApprovalBadge status={r.status} />
                <ValueBadge
                  value={{ enabled: r.fromEnabled, rolloutPercent: r.fromRolloutPercent }}
                />
                <ArrowRight className="size-3.5 text-muted-foreground" />
                <ValueBadge value={{ enabled: r.toEnabled, rolloutPercent: r.toRolloutPercent }} />
                <span className="text-muted-foreground">
                  requested by {r.requestedByName}, decided by {r.decidedByName ?? "nobody"}
                  {r.decisionComment ? `: ${r.decisionComment}` : ""}
                  {r.decidedAt ? `, ${formatDateTime(r.decidedAt)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Change history">
        <AuditTrail entries={audit} />
      </Section>
    </DetailLayout>
  );
}
