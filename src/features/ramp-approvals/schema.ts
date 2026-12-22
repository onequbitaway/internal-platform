import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

// Prefix every table with the feature ID.
export const cardRequests = pgTable(
  "ramp_approvals_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // The unique key stops a second item for the same Ramp request.
    rampRequestId: text("ramp_request_id").notNull().unique(),
    eventId: text("event_id").notNull(),
    title: text("title").notNull(),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull(),
    requesterEmail: text("requester_email").notNull(),
    url: text("url"),
    status: text("status", { enum: ["pending", "approved", "rejected", "cancelled"] })
      .notNull()
      .default("pending"),
    requiredApprovals: integer("required_approvals").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decisionSentAt: timestamp("decision_sent_at", { withTimezone: true }),
  },
  (t) => [
    index("ramp_approvals_requests_status_idx").on(t.status, t.createdAt),
    check("ramp_approvals_requests_amount_not_negative", sql`${t.amountCents} >= 0`),
  ],
);

export const cardDecisions = pgTable(
  "ramp_approvals_decisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requestId: uuid("request_id")
      .notNull()
      .references(() => cardRequests.id),
    approverId: text("approver_id").notNull(),
    approverEmail: text("approver_email").notNull(),
    approverName: text("approver_name").notNull(),
    decision: text("decision", { enum: ["approve", "reject"] }).notNull(),
    comment: text("comment"),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("ramp_approvals_decisions_one_per_approver").on(t.requestId, t.approverEmail)],
);

export type CardRequest = typeof cardRequests.$inferSelect;
export type CardDecision = typeof cardDecisions.$inferSelect;
