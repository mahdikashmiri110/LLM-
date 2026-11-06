CREATE TABLE "settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"ai_enabled" boolean DEFAULT false NOT NULL,
	"ai_model" text,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
