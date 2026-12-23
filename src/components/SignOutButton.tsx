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
        try {
          await authClient.signOut();
          router.push("/sign-in?signedOut=1");
        } catch {
          setPending(false);
        }
      }}
    >
      <LogOut />
      Sign out
    </Button>
  );
}
