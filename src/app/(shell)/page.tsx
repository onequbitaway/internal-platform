import Link from "next/link";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireActorOrRedirect } from "@/platform/auth/session";
import { registry } from "../registry";

export default async function Home() {
  const actor = await requireActorOrRedirect();
  const nav = registry.navFor(actor);
  const apps = registry.features.filter((f) => nav.some((n) => n.feature === f.id));
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {apps.length === 0 && (
        <p className="text-muted-foreground">You do not have access to an app.</p>
      )}
      {apps.map((f) => (
        <Link key={f.id} href={f.nav[0]?.href ?? `/apps/${f.id}`}>
          <Card className="hover:bg-muted/50">
            <CardHeader>
              <CardTitle>{f.name}</CardTitle>
              <CardDescription>{f.description}</CardDescription>
            </CardHeader>
          </Card>
        </Link>
      ))}
    </div>
  );
}
