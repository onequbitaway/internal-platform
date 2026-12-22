---

name: db-migration
description: Change the database schema with a Drizzle migration. Use it to add or change a table, a column or an index, and to check backfills, locks and the audit table rules.
---

# Make a database migration

Drizzle reads the tables from `src/platform/db/schema/`, `src/features/*/schema.ts` and `src/integrations/*/schema.ts`. Migrations are SQL files in `drizzle/`. The owner role `postgres` applies them. The app connects as the role `app`.

## Steps

1. Change the tables in the `schema.ts` file of the feature.
2. Run `mise run db:generate`. Drizzle writes a new SQL file in `drizzle/`.
3. Read the SQL file. Do the checks in the next section.
4. If the change needs a backfill, add the SQL to the migration or to a new migration.
5. Start the services with `mise run services:up`.
6. Run `mise run db:migrate`.
7. If the seed data must change, update `tooling/db/seed.ts`.
8. Run `mise run db:seed`.
9. Run `mise run test` and `mise run build`.
10. Commit the schema, the SQL file and the files in `drizzle/meta/` together.

## Checks

- Each table name starts with the feature ID.
- A new `NOT NULL` column on a table with data has a default, or a backfill comes first.
- A backfill on a large table runs in batches.
- A new index on a large table uses `CREATE INDEX CONCURRENTLY` in its own migration.
- A column rename or a type change locks the table. Add a new column, copy the data, then remove the old column in a later PR.
- The migration does not drop a table or a column that the code on `main` still uses.
- Money is an integer in cents.

## Audit table rules

- The audit table is append-only. Do not change or remove rows in `audit_log`.
- Do not give the role `app` UPDATE, DELETE or TRUNCATE on `audit_log`.
- Do not change or remove the triggers that block UPDATE, DELETE and TRUNCATE.
- A migration that changes `audit_log` is a platform contract change. Ask the platform owner first.

## Rules

- Do not edit a migration that is on `main`. Make a new migration.
- Do not use `drizzle-kit push`.
