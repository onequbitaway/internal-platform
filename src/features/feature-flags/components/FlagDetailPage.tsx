import Link from "next/link";
import { notFound } from "next/navigation";
import { ApprovalBadge } from "@/components/ApprovalBadge";
import { AuditTrail } from "@/components/AuditTrail";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { PageContext } from "@/platform/features/types";
import { can } from "@/platform/rbac";
import { permissions } from "../permissions";
import { changeMode, ENVIRONMENTS, formatValue, normalizeValue } from "../policy";
import { getFlag } from "../queries";
import { DecisionForm } from "./DecisionForm";
import { ValueBadge } from "./ValueBadge";
import { ValueForm } from "./ValueForm";

const time = (d: Date) => d.toISOString().slice(0, 16).replace("T", " ");

export async function FlagDetailPage({ actor, params }: PageContext) {
  const found = await getFlag(actor, params.key ?? "");
  if (!found) notFound();
  const { flag, values, requests, audit } = found;
  const pending = requests.find((r) => r.status === "pending");
  const canDecide = can(actor, permissions.approve) || can(actor, permissions.reject);
  const canEdit = (env: (typeof ENVIRONMENTS)[number]) =>
    changeMode(env) === "direct"
      ? can(actor, permissions.update)
      : !pending && can(actor, permissions.requestChange);

  return (
    <div className="flex flex-col gap-4">
      <Link href="/apps/feature-flags" className="text-sm underline">
        Back to the flags
      </Link>
      <div>
        <h2 className="font-mono text-xl font-semibold">{flag.key}</h2>
        <p className="text-sm text-muted-foreground">{flag.description}</p>
      </div>
      <Card>
        <CardContent>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Owner</dt>
            <dd>{flag.owner}</dd>
            <dt className="text-muted-foreground">Created by</dt>
            <dd>
              {flag.createdByName}, {time(flag.createdAt)}
            </dd>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Environments</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Environment</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Last change</TableHead>
                <TableHead>Change</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ENVIRONMENTS.map((env) => {
                const v = values.find((x) => x.environment === env);
                const value = normalizeValue(v ?? { enabled: false, rolloutPercent: null });
                return (
                  <TableRow key={env} className="align-top">
                    <TableCell className="font-medium capitalize">{env}</TableCell>
                    <TableCell>
                      <ValueBadge value={value} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {v ? `${v.updatedByName}, ${time(v.updatedAt)}` : "None"}
                    </TableCell>
                    <TableCell className="whitespace-normal">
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
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <p className="mt-2 text-xs text-muted-foreground">
            Development and staging changes apply at once. A production change needs approval from a
            different person.
          </p>
        </CardContent>
      </Card>

      {pending && (
        <Card data-testid="pending-request">
          <CardHeader>
            <CardTitle>Pending production change</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-sm">
              <span className="font-medium">{pending.requestedByName}</span> (
              {pending.requestedByType}) requests{" "}
              <strong>
                {formatValue({
                  enabled: pending.fromEnabled,
                  rolloutPercent: pending.fromRolloutPercent,
                })}{" "}
                to{" "}
                {formatValue({
                  enabled: pending.toEnabled,
                  rolloutPercent: pending.toRolloutPercent,
                })}
              </strong>{" "}
              in production, {time(pending.createdAt)}.
            </p>
            <p className="whitespace-pre-wrap text-sm text-muted-foreground">{pending.reason}</p>
            {canDecide &&
              (pending.requestedBy === actor.id ? (
                <p className="text-sm text-muted-foreground">
                  You made this request. A different approver must decide (maker-checker).
                </p>
              ) : (
                <DecisionForm requestId={pending.id} flagKey={flag.key} />
              ))}
          </CardContent>
        </Card>
      )}

      {requests.some((r) => r.status !== "pending") && (
        <Card>
          <CardHeader>
            <CardTitle>Production change requests</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-2 text-sm">
              {requests
                .filter((r) => r.status !== "pending")
                .map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-2">
                    <ApprovalBadge status={r.status} />
                    <span>
                      {formatValue({
                        enabled: r.fromEnabled,
                        rolloutPercent: r.fromRolloutPercent,
                      })}{" "}
                      to {formatValue({ enabled: r.toEnabled, rolloutPercent: r.toRolloutPercent })}
                    </span>
                    <span className="text-muted-foreground">
                      requested by {r.requestedByName}, decided by {r.decidedByName ?? "nobody"}
                      {r.decisionComment ? `: ${r.decisionComment}` : ""}
                      {r.decidedAt ? `, ${time(r.decidedAt)}` : ""}
                    </span>
                  </li>
                ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Change history</CardTitle>
        </CardHeader>
        <CardContent>
          <AuditTrail entries={audit} />
        </CardContent>
      </Card>
    </div>
  );
}
