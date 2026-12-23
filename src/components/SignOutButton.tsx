"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/platform/auth/client";
import { useHydrated } from "./useHydrated";

export function SignOutButton() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [pending, setPending] = useState(false);
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={!hydrated || pending}
      onClick={async () => {
        setPending(true);
        const { error } = await authClient.signOut().catch((e: unknown) => ({ error: e }));
        if (error) setPending(false);
        else router.push("/sign-in?signedOut=1");
      }}
    >
      <LogOut />
      Sign out
    </Button>
  );
}
