import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { UnauthenticatedError } from "@/platform/errors";
import type { Actor } from "./actor";
import { getAuth } from "./auth";
import { isPlatformRole } from "./roles";

/** Get the signed-in human actor, or null. */
export async function getCurrentActor(): Promise<Actor | null> {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const roles = (session.user.roles ?? []).filter(isPlatformRole);
  return { type: "human", id: session.user.id, name: session.user.name, roles };
}

/** For server actions: get the actor or throw. */
export async function requireActor(): Promise<Actor> {
  const actor = await getCurrentActor();
  if (!actor) throw new UnauthenticatedError("Sign in first");
  return actor;
}

/** For pages: get the actor or send the user to the sign-in page. */
export async function requireActorOrRedirect(): Promise<Actor> {
  const actor = await getCurrentActor();
  if (!actor) redirect("/sign-in");
  return actor;
}
