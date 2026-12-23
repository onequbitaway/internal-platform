import { cn } from "cn";
import type { ComponentProps } from "react";

const DOTS = {
  neutral: "bg-muted-foreground/50",
  info: "bg-info",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-destructive",
  brand: "bg-foreground",
} as const;

export type Tone = keyof typeof DOTS;

/** A gray status pill with a colored dot. Use one tone for each meaning in all apps. */
export function StatusBadge({
  tone,
  dot = true,
  className,
  children,
  ...props
}: ComponentProps<"span"> & { tone: Tone; dot?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1.5 rounded-full bg-background px-2 text-xs font-medium whitespace-nowrap text-foreground ring-1 ring-border ring-inset",
        className,
      )}
      {...props}
    >
      {dot && <span aria-hidden className={cn("size-1.5 rounded-full", DOTS[tone])} />}
      {children}
    </span>
  );
}
