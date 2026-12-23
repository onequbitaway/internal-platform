"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/components/useHydrated";
import { signInWithEntra } from "@/platform/auth/client";

function MicrosoftLogo() {
  return (
    <svg viewBox="0 0 21 21" className="size-4" aria-hidden>
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

export function SignInButton() {
  const hydrated = useHydrated();
  const [pending, setPending] = useState(false);
  useEffect(() => {
    // The browser can restore this page from the back-forward cache after the redirect.
    const reset = (e: PageTransitionEvent) => e.persisted && setPending(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  return (
    <Button
      size="lg"
      className="h-10 w-full"
      disabled={!hydrated || pending}
      onClick={async () => {
        setPending(true);
        try {
          await signInWithEntra("/");
        } catch {
          setPending(false);
        }
      }}
    >
      <MicrosoftLogo />
      Sign in with Microsoft Entra ID
    </Button>
  );
}
