import { Boxes } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar } from "./Avatar";
import { Breadcrumb, type ShellNavItem, SidebarNav } from "./ShellNav";
import { SignOutButton } from "./SignOutButton";

export type { ShellNavItem } from "./ShellNav";

export function PageShell({
  nav,
  user,
  children,
}: {
  nav: readonly ShellNavItem[];
  user: { name: string; roles: readonly string[] };
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-muted/40">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r bg-sidebar">
        <Link href="/" className="flex h-14 items-center gap-2.5 border-b px-4">
          <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Boxes className="size-4" />
          </span>
          <span className="font-semibold tracking-tight">Internal Platform</span>
        </Link>
        <SidebarNav nav={nav} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background/90 px-8 backdrop-blur">
          <Breadcrumb nav={nav} />
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5" data-testid="current-user">
              <Avatar name={user.name} />
              <div className="flex flex-col leading-tight">
                <span className="text-sm font-medium">{user.name}</span>
                <span className="text-xs text-muted-foreground capitalize">
                  {user.roles.join(", ") || "no roles"}
                </span>
              </div>
            </div>
            <SignOutButton />
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-8 py-8">{children}</main>
      </div>
    </div>
  );
}
