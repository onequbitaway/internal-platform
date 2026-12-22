import { defineConfig } from "drizzle-kit";

// Schemas come from the platform, each feature and each integration. No registry edit is necessary.
export default defineConfig({
  dialect: "postgresql",
  schema: [
    "./src/platform/db/schema/*.ts",
    "./src/features/*/schema.ts",
    "./src/integrations/*/schema.ts",
  ],
  out: "./drizzle",
  dbCredentials: {
    url:
      process.env.DATABASE_MIGRATION_URL ?? "postgres://postgres:postgres@localhost:5432/platform",
  },
  strict: true,
  verbose: true,
});
