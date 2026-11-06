DROP INDEX "admission_program_year_exam_idx";--> statement-breakpoint
ALTER TABLE "admission_requirements" ADD COLUMN "track" text DEFAULT 'any' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "admission_program_year_exam_track_idx" ON "admission_requirements" USING btree ("program_id","year","exam","track");