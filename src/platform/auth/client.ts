"use client";

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

/** Start the OIDC sign-in with the generic OAuth provider (Entra ID, or the local mock). */
export async function signInWithEntra(callbackURL = "/") {
  const { error } = await authClient.signIn.social({ provider: "entra", callbackURL });
  if (error) throw new Error(error.message ?? "Sign-in failed.");
}
