import { StatusBadge } from "@/components/StatusBadge";
import { type FlagState, formatValue, stateBand } from "../policy";

const TONE = { on: "success", rollout: "info", off: "neutral" } as const;

export function ValueBadge({ value, className }: { value: FlagState; className?: string }) {
  const band = stateBand(value);
  return (
    <StatusBadge tone={TONE[band]} className={className} data-state={band}>
      {formatValue(value)}
    </StatusBadge>
  );
}
