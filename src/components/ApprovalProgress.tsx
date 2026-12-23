import { cn } from "cn";

function caption(approved: number, required: number, status: string): string {
  if (status === "approved") return "Fully approved";
  if (status === "rejected") return "Rejected";
  if (status === "cancelled") return "Cancelled";
  const left = Math.max(required - approved, 0);
  return left === 1 ? "1 more approval needed" : `${left} more approvals needed`;
}

/** Approvals as a segmented bar. Example: 1 of 2. */
export function ApprovalProgress({
  approved,
  required,
  status,
  size = "default",
}: {
  approved: number;
  required: number;
  status: string;
  size?: "default" | "sm";
}) {
  const rejected = status === "rejected";
  const bar = (
    <div className="flex gap-1" aria-hidden>
      {Array.from({ length: Math.max(required, 1) }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: the segments have a fixed order.
          key={i}
          className={cn(
            "h-1.5 flex-1 rounded-full",
            size === "sm" ? "w-4 flex-none" : "",
            rejected
              ? "bg-destructive/60"
              : i < approved
                ? "bg-foreground"
                : "bg-muted-foreground/20",
          )}
        />
      ))}
    </div>
  );
  if (size === "sm") {
    return (
      <span className="inline-flex items-center gap-2 tabular-nums">
        {bar}
        <span className="text-xs text-muted-foreground">
          {approved}/{required}
        </span>
      </span>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium">Approvals</span>
        <span className="tabular-nums" data-testid="approval-count">
          {approved} of {required}
        </span>
      </div>
      {bar}
      <p className="text-xs text-muted-foreground">{caption(approved, required, status)}</p>
    </div>
  );
}
