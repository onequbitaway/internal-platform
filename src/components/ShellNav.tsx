"use client";

import { cn } from "cn";
import { ChevronRight, Home } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavIconName } from "@/platform/features/types";
import { NavIcon } from "./NavIcon";

export interface ShellNavItem {
  label: string;
  href: string;
  icon?: NavIconName;
}

const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

export function SidebarNav({ nav }: { nav: readonly ShellNavItem[] }) {
  const pathname = usePathname();
  const item = (href: string, label: string, icon: React.ReactNode, active: boolean) => (
    <Link
      key={href}
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
        active && "bg-primary/10 font-medium text-primary hover:bg-primary/10 hover:text-primary",
      )}
    >
      {icon}
      {label}
    </Link>
  );
  return (
    <nav className="flex flex-col gap-0.5 p-3">
      {item("/", "Overview", <Home className="size-4" aria-hidden />, pathname === "/")}
      <p className="mt-4 mb-1 px-2.5 text-xs font-medium tracking-wide text-muted-foreground/70 uppercase">
        Apps
      </p>
      {nav.map((n) =>
        item(
          n.href,
          n.label,
          <NavIcon name={n.icon} className="size-4" />,
          isActive(pathname, n.href),
        ),
      )}
    </nav>
  );
}

export function Breadcrumb({ nav }: { nav: readonly ShellNavItem[] }) {
  const pathname = usePathname();
  const current = nav.find((n) => isActive(pathname, n.href));
  const detail = current && pathname !== current.href;
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
      <Link href="/" className="text-muted-foreground hover:text-foreground">
        Overview
      </Link>
      {current && (
        <>
          <ChevronRight className="size-3.5 text-muted-foreground" />
          <Link
            href={current.href}
            className={detail ? "text-muted-foreground hover:text-foreground" : "font-medium"}
          >
            {current.label}
          </Link>
        </>
      )}
      {detail && (
        <>
          <ChevronRight className="size-3.5 text-muted-foreground" />
          <span className="font-medium">Details</span>
        </>
      )}
    </nav>
  );
}
