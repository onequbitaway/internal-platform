import { SignInButton } from "./SignInButton";

export default function SignIn() {
  return (
    <main className="mx-auto flex max-w-sm flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-xl font-semibold">Internal Platform</h1>
      <SignInButton />
      <p className="text-sm text-muted-foreground">
        Local mock Entra ID: type <code>requester</code>, <code>approver</code>,{" "}
        <code>approver2</code> or <code>admin</code> as the user name.
      </p>
    </main>
  );
}
