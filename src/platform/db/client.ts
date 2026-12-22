import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/platform/env";

function create() {
  return drizzle(postgres(env().DATABASE_URL, { max: 10 }));
}

export type Db = ReturnType<typeof create>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export type DbOrTx = Db | Tx;

const globalForDb = globalThis as unknown as { platformDb?: Db };

/** The shared database client. It connects as the app role, which has no UPDATE or DELETE on the audit table. */
export function getDb(): Db {
  globalForDb.platformDb ??= create();
  return globalForDb.platformDb;
}
