import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.url(),
  BETTER_AUTH_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  OIDC_DISCOVERY_URL: z.url(),
  OIDC_CLIENT_ID: z.string().min(1),
  OIDC_CLIENT_SECRET: z.string().min(1),
  INTEGRATIONS_MODE: z.enum(["mock", "live"]).default("mock"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Read and validate the environment one time. The read is lazy, so `next build` does not need runtime secrets. */
export function env(): Env {
  cached ??= schema.parse(process.env);
  return cached;
}
