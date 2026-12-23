import {
  CreditCard,
  Flag,
  LayoutGrid,
  type LucideIcon,
  ReceiptText,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import type { NavIconName } from "@/platform/features/types";

const ICONS: Record<NavIconName, LucideIcon> = {
  app: LayoutGrid,
  receipt: ReceiptText,
  "credit-card": CreditCard,
  "shield-check": ShieldCheck,
  flag: Flag,
  scroll: ScrollText,
};

export function NavIcon({ name, className }: { name?: NavIconName; className?: string }) {
  const Icon = ICONS[name ?? "app"];
  return <Icon className={className} aria-hidden />;
}
