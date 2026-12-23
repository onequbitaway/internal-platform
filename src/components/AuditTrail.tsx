import type { AuditRecord } from "@/platform/audit";
import { Avatar } from "./Avatar";
import { formatDateTime, formatDetailValue, humanizeAction, humanizeKey } from "./format";
import { StatusBadge } from "./StatusBadge";

const INLINE_FIELDS = 4;

function Details({ data }: { data: Record<string, unknown> }) {
  const entries = Object.entries(data);
  const currency = typeof data.currency === "string" ? data.currency : undefined;
  const list = (
    <dl className="mt-1.5 flex flex-wrap gap-1.5">
      {entries.map(([k, v]) => (
        <div
          key={k}
          className="flex max-w-full min-w-0 gap-1 rounded-md bg-muted px-2 py-0.5 text-xs"
        >
          <dt className="shrink-0 text-muted-foreground">{humanizeKey(k)}:</dt>
          <dd className="min-w-0 break-words">{formatDetailValue(k, v, currency)}</dd>
        </div>
      ))}
    </dl>
  );
  if (entries.length <= INLINE_FIELDS) return list;
  return (
    <details className="group mt-1">
      <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
        {entries.length} details
      </summary>
      {list}
    </details>
  );
}

/** The audit rows as a timeline, newest first. */
export function AuditTrail({
  entries,
  showEntity = false,
}: {
  entries: readonly AuditRecord[];
  showEntity?: boolean;
}) {
  if (entries.length === 0)
    return <p className="text-sm text-muted-foreground">No audit records.</p>;
  return (
    <ol className="flex flex-col" data-testid="audit-trail">
      {entries.map((e, i) => (
        <li key={e.id} className="relative flex gap-3 pb-5 last:pb-0">
          {i < entries.length - 1 && (
            <span aria-hidden className="absolute top-9 bottom-1 left-4 w-px bg-border" />
          )}
          <Avatar name={e.actorName} agent={e.actorType === "agent"} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              <span className="font-medium">{e.actorName}</span>
              {e.actorType !== "human" && (
                <StatusBadge tone={e.actorType === "agent" ? "info" : "neutral"}>
                  {e.actorType}
                </StatusBadge>
              )}
              <span>{humanizeAction(e.action)}</span>
              <time className="ml-auto text-xs text-muted-foreground" dateTime={e.at.toISOString()}>
                {formatDateTime(e.at)}
              </time>
            </div>
            <div className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
              <code>{e.action}</code>
              {showEntity && (
                <span className="break-all">
                  {e.entityType}/{e.entityId}
                </span>
              )}
            </div>
            {e.data && Object.keys(e.data).length > 0 && (
              <Details data={e.data as Record<string, unknown>} />
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
