import { cn } from "cn";
import { Bot } from "lucide-react";
import { initials } from "./format";

export function Avatar({
  name,
  agent = false,
  className,
}: {
  name: string;
  agent?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold",
        agent ? "bg-info/10 text-info" : "bg-primary/10 text-primary",
        className,
      )}
    >
      {agent ? <Bot className="size-4" /> : initials(name)}
    </span>
  );
}
