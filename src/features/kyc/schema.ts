import { index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

const CHECK_RESULT = ["pending", "pass", "review", "fail"] as const;

// Prefix every table with the feature ID.
export const kycCases = pgTable(
  "kyc_cases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerName: text("customer_name").notNull(),
    customerType: text("customer_type", { enum: ["individual", "business"] }).notNull(),
    /** ISO 3166-1 alpha-2 code, for example "DE". */
    country: text("country").notNull(),
    riskLevel: text("risk_level", { enum: ["low", "medium", "high"] }).notNull(),
    checkIdDocument: text("check_id_document", { enum: CHECK_RESULT }).notNull(),
    checkSanctions: text("check_sanctions", { enum: CHECK_RESULT }).notNull(),
    checkAddress: text("check_address", { enum: CHECK_RESULT }).notNull(),
    status: text("status", { enum: ["pending", "info_requested", "approved", "rejected"] })
      .notNull()
      .default("pending"),
    requiredApprovals: integer("required_approvals").notNull(),
    requestedBy: text("requested_by").notNull(),
    requestedByName: text("requested_by_name").notNull(),
    requestedByType: text("requested_by_type", { enum: ["human", "agent", "system"] }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
  },
  (t) => [index("kyc_cases_status_idx").on(t.status, t.createdAt)],
);

export const kycDecisions = pgTable(
  "kyc_decisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => kycCases.id),
    approverId: text("approver_id").notNull(),
    approverName: text("approver_name").notNull(),
    decision: text("decision", { enum: ["approve", "reject"] }).notNull(),
    comment: text("comment"),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("kyc_decisions_one_per_approver").on(t.caseId, t.approverId)],
);

export const kycNotes = pgTable(
  "kyc_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => kycCases.id),
    kind: text("kind", { enum: ["note", "info_request", "response"] }).notNull(),
    body: text("body").notNull(),
    authorId: text("author_id").notNull(),
    authorName: text("author_name").notNull(),
    authorType: text("author_type", { enum: ["human", "agent", "system"] }).notNull(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("kyc_notes_case_idx").on(t.caseId, t.at)],
);

export type KycCase = typeof kycCases.$inferSelect;
export type KycDecision = typeof kycDecisions.$inferSelect;
export type KycNote = typeof kycNotes.$inferSelect;
