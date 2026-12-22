import { PageShell } from "@/components/PageShell";
import { requireActorOrRedirect } from "@/platform/auth/session";
import { registry } from "../registry";

export default async function ShellLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireActorOrRedirect();
  return (
    <PageShell nav={registry.navFor(actor)} user={actor}>
      {children}
    </PageShell>
  );
}
