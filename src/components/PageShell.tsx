import Link from "next/link";
import type { ReactNode } from "react";
import { SignOutButton } from "./SignOutButton";

export interface ShellNavItem {
  label: string;
  href: string;
}

export function PageShell({
  nav,
  user,
  title,
  actions,
  children,
}: {
  nav: readonly ShellNavItem[];
  user: { name: string; roles: readonly string[] };
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r bg-muted/30 p-4">
        <Link href="/" className="mb-6 block font-semibold">
          Internal Platform
        </Link>
        <nav className="flex flex-col gap-1 text-sm">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="rounded px-2 py-1 hover:bg-muted">
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b px-6 py-3">
          <h1 className="text-lg font-semibold">{title}</h1>
          <div className="flex items-center gap-3 text-sm">
            {actions}
            <span data-testid="current-user">
              {user.name}{" "}
              <span className="text-muted-foreground">({user.roles.join(", ") || "no roles"})</span>
            </span>
            <SignOutButton />
          </div>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
