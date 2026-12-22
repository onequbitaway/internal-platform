CREATE TABLE "refunds_decisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"refund_id" uuid NOT NULL,
	"approver_id" text NOT NULL,
	"approver_name" text NOT NULL,
	"decision" text NOT NULL,
	"comment" text,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refunds_decisions_one_per_approver" UNIQUE("refund_id","approver_id")
);
--> statement-breakpoint
CREATE TABLE "refunds_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_name" text NOT NULL,
	"customer_email" text NOT NULL,
	"payment_reference" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"currency" text DEFAULT 'USD' NOT NULL,
	"reason" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"required_approvals" integer NOT NULL,
	"requested_by" text NOT NULL,
	"requested_by_name" text NOT NULL,
	"requested_by_type" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone,
	CONSTRAINT "refunds_requests_amount_positive" CHECK ("refunds_requests"."amount_cents" > 0)
);
--> statement-breakpoint
ALTER TABLE "refunds_decisions" ADD CONSTRAINT "refunds_decisions_refund_id_refunds_requests_id_fk" FOREIGN KEY ("refund_id") REFERENCES "public"."refunds_requests"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "refunds_requests_status_idx" ON "refunds_requests" USING btree ("status","created_at");