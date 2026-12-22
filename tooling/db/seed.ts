// Load seed data: the platform users, then each src/features/*/seed.ts and src/integrations/*/seed.ts.
// Each seed must be safe to run again (use onConflictDoNothing).
import { Glob } from "bun";
import { sql } from "drizzle-orm";
import { getDb } from "@/platform/db/client";
import { account, user } from "@/platform/db/schema/auth";

export const TENANT_ID = "11111111-1111-1111-1111-111111111111";

// The same users as tooling/mock-oauth2/config.json. The account ID is "<tid>:<oid>".
export const SEED_USERS = [
  {
    id: "usr_requester",
    name: "Riley Requester",
    email: "requester@contoso.example",
    oid: "00000000-0000-0000-0000-000000000001",
    roles: ["requester"],
  },
  {
    id: "usr_approver",
    name: "Avery Approver",
    email: "approver@contoso.example",
    oid: "00000000-0000-0000-0000-000000000002",
    roles: ["requester", "approver"],
  },
  {
    id: "usr_admin",
    name: "Ari Admin",
    email: "admin@contoso.example",
    oid: "00000000-0000-0000-0000-000000000003",
    roles: ["requester", "approver", "admin"],
  },
  {
    id: "usr_approver2",
    name: "Blake Approver",
    email: "approver2@contoso.example",
    oid: "00000000-0000-0000-0000-000000000004",
    roles: ["requester", "approver"],
  },
] as const;

const db = getDb();
for (const u of SEED_USERS) {
  await db
    .insert(user)
    .values({
      id: u.id,
      name: u.name,
      email: u.email,
      emailVerified: true,
      entraOid: u.oid,
      entraTid: TENANT_ID,
      roles: [...u.roles],
    })
    .onConflictDoNothing();
  await db
    .insert(account)
    .values({
      id: `acc_${u.id}`,
      accountId: `${TENANT_ID}:${u.oid}`,
      providerId: "entra",
      userId: u.id,
    })
    .onConflictDoNothing();
}
console.log(`Seeded ${SEED_USERS.length} users.`);

for (const pattern of ["src/features/*/seed.ts", "src/integrations/*/seed.ts"]) {
  for await (const file of new Glob(pattern).scan(".")) {
    const mod = (await import(`${process.cwd()}/${file}`)) as {
      seed?: (db: typeof getDb extends () => infer D ? D : never) => Promise<void>;
    };
    if (mod.seed) {
      await mod.seed(db);
      console.log(`Seeded ${file}.`);
    }
  }
}
await db.execute(sql`select 1`);
process.exit(0);
