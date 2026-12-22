CREATE TABLE "ramp_approvals_decisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"approver_id" text NOT NULL,
	"approver_email" text NOT NULL,
	"approver_name" text NOT NULL,
	"decision" text NOT NULL,
	"comment" text,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ramp_approvals_decisions_one_per_approver" UNIQUE("request_id","approver_email")
);
--> statement-breakpoint
CREATE TABLE "ramp_approvals_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ramp_request_id" text NOT NULL,
	"event_id" text NOT NULL,
	"title" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"currency" text NOT NULL,
	"requester_email" text NOT NULL,
	"url" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"required_approvals" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone,
	"decision_sent_at" timestamp with time zone,
	CONSTRAINT "ramp_approvals_requests_ramp_request_id_unique" UNIQUE("ramp_request_id"),
	CONSTRAINT "ramp_approvals_requests_amount_not_negative" CHECK ("ramp_approvals_requests"."amount_cents" >= 0)
);
--> statement-breakpoint
ALTER TABLE "ramp_approvals_decisions" ADD CONSTRAINT "ramp_approvals_decisions_request_id_ramp_approvals_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."ramp_approvals_requests"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ramp_approvals_requests_status_idx" ON "ramp_approvals_requests" USING btree ("status","created_at");