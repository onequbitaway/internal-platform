import { Badge } from "@/components/ui/badge";
import { type FlagState, formatValue, stateBand } from "../policy";

const VARIANT = { on: "default", rollout: "secondary", off: "outline" } as const;

export function ValueBadge({ value }: { value: FlagState }) {
  const band = stateBand(value);
  return (
    <Badge variant={VARIANT[band]} data-state={band}>
      {formatValue(value)}
    </Badge>
  );
}
