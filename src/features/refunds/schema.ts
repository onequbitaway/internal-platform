import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

// Prefix every table with the feature ID.
export const refundRequests = pgTable(
  "refunds_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email").notNull(),
    paymentReference: text("payment_reference").notNull(),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("USD"),
    reason: text("reason").notNull(),
    internalNote: text("internal_note"),
    status: text("status", { enum: ["pending", "approved", "rejected", "cancelled"] })
      .notNull()
      .default("pending"),
    requiredApprovals: integer("required_approvals").notNull(),
    requestedBy: text("requested_by").notNull(),
    requestedByName: text("requested_by_name").notNull(),
    requestedByType: text("requested_by_type", { enum: ["human", "agent", "system"] }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
  },
  (t) => [
    index("refunds_requests_status_idx").on(t.status, t.createdAt),
    check("refunds_requests_amount_positive", sql`${t.amountCents} > 0`),
  ],
);

export const refundDecisions = pgTable(
  "refunds_decisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    refundId: uuid("refund_id")
      .notNull()
      .references(() => refundRequests.id),
    approverId: text("approver_id").notNull(),
    approverName: text("approver_name").notNull(),
    decision: text("decision", { enum: ["approve", "reject"] }).notNull(),
    comment: text("comment"),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  // The database also stops a second decision from the same approver.
  (t) => [unique("refunds_decisions_one_per_approver").on(t.refundId, t.approverId)],
);

export type RefundRequest = typeof refundRequests.$inferSelect;
export type RefundDecision = typeof refundDecisions.$inferSelect;
