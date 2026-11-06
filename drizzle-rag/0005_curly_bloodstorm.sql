CREATE TABLE "recommendation_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"created_on" date NOT NULL,
	"language" text NOT NULL,
	"question" text NOT NULL,
	"status" text NOT NULL,
	"recommended" text[] DEFAULT '{}'::text[] NOT NULL,
	"explained_by" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX "recommendation_logs_created_idx" ON "recommendation_logs" USING btree ("created_on");