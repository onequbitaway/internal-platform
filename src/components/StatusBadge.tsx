import { cn } from "cn";
import type { ComponentProps } from "react";

const TONES = {
  neutral: "bg-muted text-muted-foreground ring-foreground/10",
  info: "bg-info/10 text-info ring-info/25",
  success: "bg-success/10 text-success ring-success/25",
  warning: "bg-warning/15 text-warning-foreground ring-warning/40",
  danger: "bg-destructive/10 text-destructive ring-destructive/25",
  brand: "bg-primary/10 text-primary ring-primary/25",
} as const;

export type Tone = keyof typeof TONES;

/** A colored status pill. Use one tone for each meaning in all apps. */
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
        "inline-flex h-5 shrink-0 items-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        TONES[tone],
        className,
      )}
      {...props}
    >
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
