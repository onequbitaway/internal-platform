import { Check, X } from "lucide-react";
import { formatDateTime } from "./format";

export interface DecisionItem {
  id: string;
  name: string;
  decision: string;
  comment?: string | null;
  at: Date;
}

const LABEL: Record<string, string> = {
  approve: "approved",
  reject: "rejected",
  request_info: "requested information",
};

/** The list of approver decisions on a request. */
export function Decisions({ items }: { items: readonly DecisionItem[] }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">No decisions yet.</p>;
  return (
    <ul className="flex flex-col gap-3 text-sm">
      {items.map((d) => (
        <li key={d.id} className="flex gap-3">
          <span
            className={
              d.decision === "approve"
                ? "grid size-6 shrink-0 place-items-center rounded-full bg-foreground text-background"
                : d.decision === "reject"
                  ? "grid size-6 shrink-0 place-items-center rounded-full bg-destructive/10 text-destructive"
                  : "grid size-6 shrink-0 place-items-center rounded-full bg-muted text-foreground"
            }
          >
            {d.decision === "reject" ? <X className="size-3.5" /> : <Check className="size-3.5" />}
          </span>
          <div className="min-w-0">
            <p>
              <span className="font-medium">{d.name}</span> {LABEL[d.decision] ?? d.decision}
            </p>
            {d.comment && <p className="break-words text-muted-foreground">“{d.comment}”</p>}
            <time className="text-xs text-muted-foreground">{formatDateTime(d.at)}</time>
          </div>
        </li>
      ))}
    </ul>
  );
}
