"use client";

import { Button } from "@/components/ui/button";
import { signInWithEntra } from "@/platform/auth/client";

export function SignInButton() {
  return <Button onClick={() => signInWithEntra("/")}>Sign in with Microsoft Entra ID</Button>;
}
