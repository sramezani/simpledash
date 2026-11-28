-- One plan with a free trial (docs/SPEC.md section 16, Nov 28, 2026), and Revenue from Stripe
-- removed (section 28.3).
-- Every existing account gets a 30-day trial from the moment this runs: now() is the same for
-- every row in the statement. New accounts get sign-up plus 30 days from createUserRows.
-- The revenue tables go: the code that read them was removed in the deploy before.
DROP TABLE "revenue_day" CASCADE;--> statement-breakpoint
DROP TABLE "revenue_source" CASCADE;--> statement-breakpoint
ALTER TABLE "billing" ADD COLUMN "trial_ends_at" timestamp with time zone DEFAULT now() + interval '30 days' NOT NULL;--> statement-breakpoint
ALTER TABLE "billing" ADD COLUMN "trial_reminder_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "billing" ADD COLUMN "trial_ended_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "billing" ADD COLUMN "plan_change_sent_at" timestamp with time zone;