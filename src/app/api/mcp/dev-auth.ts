import type { AuthInfo } from "@modelcontextprotocol/server";
import type { Actor } from "@/platform/auth/actor";
import { isPlatformRole } from "@/platform/auth/roles";

/** The prefix of a local development token. The full token is "dev:<email of a seeded user>". */
export const DEV_TOKEN_PREFIX = "dev:";

export interface DevUser {
  id: string;
  name: string;
  roles: readonly string[];
}

export type FindUserByEmail = (email: string) => Promise<DevUser | null | undefined>;

/** Local development auth is on only when NODE_ENV is not "production". */
export function devAuthEnabled(nodeEnv = process.env.NODE_ENV): boolean {
  return nodeEnv !== "production";
}

/**
 * Make the verifyToken function for withMcpAuth.
 * It maps a "dev:<email>" token to the user with that email. The actor type is always "agent".
 * It returns undefined for all tokens in production, so withMcpAuth sends 401.
 */
export function createDevTokenVerifier(
  findUserByEmail: FindUserByEmail,
  enabled = devAuthEnabled(),
) {
  return async (_req: Request, token?: string): Promise<AuthInfo | undefined> => {
    if (!enabled || !token?.startsWith(DEV_TOKEN_PREFIX)) return undefined;
    const email = token.slice(DEV_TOKEN_PREFIX.length).trim().toLowerCase();
    if (!email) return undefined;
    const user = await findUserByEmail(email);
    if (!user) return undefined;
    const actor: Actor = {
      type: "agent",
      id: user.id,
      name: `${user.name} (MCP)`,
      roles: user.roles.filter(isPlatformRole),
    };
    return { token, clientId: "local-dev", scopes: [], extra: { actor } };
  };
}

/** Get the platform actor that the token verifier put on the auth info. */
export function actorFromAuthInfo(authInfo: AuthInfo | undefined): Actor | undefined {
  const actor = authInfo?.extra?.actor as Actor | undefined;
  return actor?.type === "agent" ? actor : undefined;
}
