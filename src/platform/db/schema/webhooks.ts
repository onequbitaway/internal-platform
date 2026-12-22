import { jsonb, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

// Idempotency table for inbound webhooks. One row for each (integration, event ID).
export const webhookEvents = pgTable(
  "webhook_events",
  {
    integration: text("integration").notNull(),
    eventId: text("event_id").notNull(),
    type: text("type").notNull(),
    payload: jsonb("payload"),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.integration, t.eventId] })],
);
