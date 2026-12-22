import { Badge } from "@/components/ui/badge";
import type { AuditRecord } from "@/platform/audit";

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
    <ol className="flex flex-col gap-2 text-sm" data-testid="audit-trail">
      {entries.map((e) => (
        <li key={e.id} className="rounded border p-2">
          <div className="flex flex-wrap items-center gap-2">
            <time className="text-muted-foreground">
              {e.at.toISOString().replace("T", " ").slice(0, 19)}
            </time>
            <Badge variant={e.actorType === "agent" ? "destructive" : "outline"}>
              {e.actorType}
            </Badge>
            <span className="font-medium">{e.actorName}</span>
            <code>{e.action}</code>
            {showEntity && (
              <span className="text-muted-foreground">
                {e.entityType}/{e.entityId}
              </span>
            )}
          </div>
          {e.data && Object.keys(e.data).length > 0 && (
            <pre className="mt-1 overflow-x-auto text-xs text-muted-foreground">
              {JSON.stringify(e.data)}
            </pre>
          )}
        </li>
      ))}
    </ol>
  );
}
