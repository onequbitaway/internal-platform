CREATE TABLE "feature_flags_change_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"flag_id" uuid NOT NULL,
	"from_enabled" boolean NOT NULL,
	"from_rollout_percent" integer,
	"to_enabled" boolean NOT NULL,
	"to_rollout_percent" integer,
	"reason" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"requested_by" text NOT NULL,
	"requested_by_name" text NOT NULL,
	"requested_by_type" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_by" text,
	"decided_by_name" text,
	"decision_comment" text,
	"decided_at" timestamp with time zone,
	CONSTRAINT "feature_flags_change_requests_rollout_range" CHECK ("feature_flags_change_requests"."to_rollout_percent" is null or ("feature_flags_change_requests"."to_rollout_percent" between 0 and 100))
);
--> statement-breakpoint
CREATE TABLE "feature_flags_values" (
	"flag_id" uuid NOT NULL,
	"environment" text NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"rollout_percent" integer,
	"updated_by" text NOT NULL,
	"updated_by_name" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feature_flags_values_flag_id_environment_pk" PRIMARY KEY("flag_id","environment"),
	CONSTRAINT "feature_flags_values_rollout_range" CHECK ("feature_flags_values"."rollout_percent" is null or ("feature_flags_values"."rollout_percent" between 0 and 100))
);
--> statement-breakpoint
CREATE TABLE "feature_flags_flags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"description" text NOT NULL,
	"owner" text NOT NULL,
	"created_by" text NOT NULL,
	"created_by_name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feature_flags_flags_key_unique" UNIQUE("key")
);
--> statement-breakpoint
ALTER TABLE "feature_flags_change_requests" ADD CONSTRAINT "feature_flags_change_requests_flag_id_feature_flags_flags_id_fk" FOREIGN KEY ("flag_id") REFERENCES "public"."feature_flags_flags"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feature_flags_values" ADD CONSTRAINT "feature_flags_values_flag_id_feature_flags_flags_id_fk" FOREIGN KEY ("flag_id") REFERENCES "public"."feature_flags_flags"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "feature_flags_change_requests_flag_idx" ON "feature_flags_change_requests" USING btree ("flag_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "feature_flags_change_requests_one_pending" ON "feature_flags_change_requests" USING btree ("flag_id") WHERE "feature_flags_change_requests"."status" = 'pending';