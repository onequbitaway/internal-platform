import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { genericOAuth } from "better-auth/plugins";
import { getDb } from "@/platform/db/client";
import * as authSchema from "@/platform/db/schema/auth";
import { env } from "@/platform/env";
import { mapEntraRoles } from "./roles";

export const ENTRA_PROVIDER_ID = "entra";

type EntraProfile = {
  oid?: unknown;
  tid?: unknown;
  name?: unknown;
  email?: unknown;
  preferred_username?: unknown;
  roles?: unknown;
};

const str = (v: unknown) => (typeof v === "string" ? v : undefined);

function createAuth() {
  const e = env();
  return betterAuth({
    baseURL: e.BETTER_AUTH_URL,
    secret: e.BETTER_AUTH_SECRET,
    database: drizzleAdapter(getDb(), { provider: "pg", schema: authSchema }),
    user: {
      additionalFields: {
        entraOid: { type: "string", required: false, input: false },
        entraTid: { type: "string", required: false, input: false },
        roles: { type: "string[]", required: false, input: false },
      },
    },
    plugins: [
      genericOAuth({
        config: [
          {
            providerId: ENTRA_PROVIDER_ID,
            name: "Microsoft Entra ID",
            discoveryUrl: e.OIDC_DISCOVERY_URL,
            clientId: e.OIDC_CLIENT_ID,
            clientSecret: e.OIDC_CLIENT_SECRET,
            scopes: ["openid", "profile", "email"],
            pkce: true,
            // Entra ID must list this URL as a front-channel logout redirect URI.
            postLogoutRedirectURI: "/sign-in?signedOut=1",
            overrideUserInfo: true,
            // The account key is tid:oid. Entra keeps oid stable for a user in a tenant.
            accountSubject: ({ profile }) => {
              const p = profile as EntraProfile;
              const oid = str(p.oid);
              const tid = str(p.tid);
              if (!oid || !tid) throw new Error("The ID token has no oid or tid claim");
              return `${tid}:${oid}`;
            },
            mapProfileToUser: (profile) => {
              const p = profile as EntraProfile;
              return {
                name: str(p.name) ?? str(p.preferred_username) ?? "Unknown",
                email: str(p.email) ?? str(p.preferred_username),
                emailVerified: true,
                entraOid: str(p.oid),
                entraTid: str(p.tid),
                roles: mapEntraRoles(p.roles),
              };
            },
          },
        ],
      }),
      nextCookies(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let cached: Auth | undefined;

export function getAuth(): Auth {
  cached ??= createAuth();
  return cached;
}
