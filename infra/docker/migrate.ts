// Container entry point for the migrations. Each ECS task runs it before the app starts.
// An advisory lock makes the tasks apply the migrations one at a time.
// The next task gets the lock after the first task completes. Then it finds no new migrations.
import postgres from "postgres";

const LOCK_ID = 7_349_201;
const url = process.env.DATABASE_MIGRATION_URL;
if (!url) throw new Error("Set DATABASE_MIGRATION_URL");

const lock = postgres(url, { max: 1, onnotice: () => {} });
await lock`select pg_advisory_lock(${LOCK_ID})`;
try {
  await import("../../tooling/db/migrate");
} finally {
  await lock`select pg_advisory_unlock(${LOCK_ID})`;
  await lock.end();
}
