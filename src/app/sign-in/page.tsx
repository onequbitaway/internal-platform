import { Boxes, CircleCheck } from "lucide-react";
import { SignInButton } from "./SignInButton";

const MOCK_USERS = ["requester", "approver", "approver2", "admin"];

export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { signedOut } = await searchParams;
  return (
    <main className="flex flex-1 items-center justify-center bg-gradient-to-b from-primary/10 via-background to-background p-6">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-2xl border bg-card p-8 shadow-sm">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Boxes className="size-6" />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Internal Platform</h1>
            <p className="text-sm text-muted-foreground">Sign in with your company account.</p>
          </div>
        </div>
        {signedOut && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2 text-sm text-success"
          >
            <CircleCheck className="size-4" />
            You signed out. Sign in again to switch users.
          </p>
        )}
        <SignInButton />
        <div className="rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
          <p className="mb-2 font-medium text-foreground">Local mock Entra ID users</p>
          <div className="flex flex-wrap gap-1.5">
            {MOCK_USERS.map((u) => (
              <code key={u} className="rounded bg-background px-1.5 py-0.5 ring-1 ring-border">
                {u}
              </code>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
