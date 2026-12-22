import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const ENVIRONMENT_VALUES = ["development", "staging", "production"] as const;

// Prefix every table with the feature ID.
export const flags = pgTable("feature_flags_flags", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull().unique(),
  description: text("description").notNull(),
  owner: text("owner").notNull(),
  createdBy: text("created_by").notNull(),
  createdByName: text("created_by_name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// One row for each flag and environment. A null rollout percent means all traffic.
export const flagValues = pgTable(
  "feature_flags_values",
  {
    flagId: uuid("flag_id")
      .notNull()
      .references(() => flags.id),
    environment: text("environment", { enum: ENVIRONMENT_VALUES }).notNull(),
    enabled: boolean("enabled").notNull().default(false),
    rolloutPercent: integer("rollout_percent"),
    updatedBy: text("updated_by").notNull(),
    updatedByName: text("updated_by_name").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.flagId, t.environment] }),
    check(
      "feature_flags_values_rollout_range",
      sql`${t.rolloutPercent} is null or (${t.rolloutPercent} between 0 and 100)`,
    ),
  ],
);

// A request to change the production value. The value changes only when a different person approves it.
export const changeRequests = pgTable(
  "feature_flags_change_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    flagId: uuid("flag_id")
      .notNull()
      .references(() => flags.id),
    fromEnabled: boolean("from_enabled").notNull(),
    fromRolloutPercent: integer("from_rollout_percent"),
    toEnabled: boolean("to_enabled").notNull(),
    toRolloutPercent: integer("to_rollout_percent"),
    reason: text("reason").notNull(),
    status: text("status", { enum: ["pending", "approved", "rejected", "cancelled"] })
      .notNull()
      .default("pending"),
    requestedBy: text("requested_by").notNull(),
    requestedByName: text("requested_by_name").notNull(),
    requestedByType: text("requested_by_type", { enum: ["human", "agent", "system"] }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    decidedBy: text("decided_by"),
    decidedByName: text("decided_by_name"),
    decisionComment: text("decision_comment"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
  },
  (t) => [
    index("feature_flags_change_requests_flag_idx").on(t.flagId, t.createdAt),
    // The database also stops a second pending request for the same flag.
    uniqueIndex("feature_flags_change_requests_one_pending")
      .on(t.flagId)
      .where(sql`${t.status} = 'pending'`),
    check(
      "feature_flags_change_requests_rollout_range",
      sql`${t.toRolloutPercent} is null or (${t.toRolloutPercent} between 0 and 100)`,
    ),
  ],
);

export type Flag = typeof flags.$inferSelect;
export type FlagValue = typeof flagValues.$inferSelect;
export type ChangeRequest = typeof changeRequests.$inferSelect;
