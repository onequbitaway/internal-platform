import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Prefix every table with the feature ID.
export const __camel__Items = pgTable("__snake___items", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type __Pascal__Item = typeof __camel__Items.$inferSelect;
