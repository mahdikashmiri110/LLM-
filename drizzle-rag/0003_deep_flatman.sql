CREATE TABLE "admission_requirements" (
	"id" serial PRIMARY KEY NOT NULL,
	"program_id" integer NOT NULL,
	"year" integer NOT NULL,
	"exam" text NOT NULL,
	"subject_combinations" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"min_total_score" integer,
	"min_subject_scores" jsonb,
	"notes" text,
	"source_url" text,
	"collected_at" date,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "careers" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" jsonb NOT NULL,
	"onet_code" text,
	"esco_uri" text,
	"isco_code" text,
	"source_url" text,
	"collected_at" date,
	"is_demo" boolean DEFAULT false NOT NULL,
	CONSTRAINT "careers_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "courses" (
	"id" serial PRIMARY KEY NOT NULL,
	"program_id" integer NOT NULL,
	"name" jsonb NOT NULL,
	"semester" integer,
	"credits" integer,
	"source_url" text,
	"collected_at" date,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "faculties" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"university" text NOT NULL,
	"name" jsonb NOT NULL,
	"source_url" text,
	"collected_at" date,
	"is_demo" boolean DEFAULT false NOT NULL,
	CONSTRAINT "faculties_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "faq" (
	"id" serial PRIMARY KEY NOT NULL,
	"program_id" integer,
	"university" text NOT NULL,
	"language" text NOT NULL,
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"source_url" text,
	"collected_at" date,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "program_careers" (
	"program_id" integer NOT NULL,
	"career_id" integer NOT NULL,
	CONSTRAINT "program_careers_program_id_career_id_pk" PRIMARY KEY("program_id","career_id")
);
--> statement-breakpoint
CREATE TABLE "program_chunks" (
	"id" serial PRIMARY KEY NOT NULL,
	"program_id" integer NOT NULL,
	"section" text NOT NULL,
	"language" text NOT NULL,
	"chunk_index" integer NOT NULL,
	"content" text NOT NULL,
	"embedding" vector(384) NOT NULL,
	"embedding_model" text NOT NULL,
	"fts_config" "regconfig" NOT NULL,
	"search_vector" "tsvector" GENERATED ALWAYS AS (to_tsvector(fts_config, content)) STORED NOT NULL,
	"source_url" text,
	"collected_at" date,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "program_skills" (
	"program_id" integer NOT NULL,
	"skill_id" integer NOT NULL,
	CONSTRAINT "program_skills_program_id_skill_id_pk" PRIMARY KEY("program_id","skill_id")
);
--> statement-breakpoint
CREATE TABLE "programs" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"university" text NOT NULL,
	"code" text,
	"faculty_id" integer,
	"degree_level" text NOT NULL,
	"name" jsonb NOT NULL,
	"isced_field" text,
	"instruction_languages" text[] DEFAULT '{}'::text[] NOT NULL,
	"duration_years" numeric,
	"credits" integer,
	"content_hash" text NOT NULL,
	"source_url" text,
	"collected_at" date,
	"is_demo" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "programs_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "skills" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" jsonb NOT NULL,
	"esco_uri" text,
	"source_url" text,
	"collected_at" date,
	"is_demo" boolean DEFAULT false NOT NULL,
	CONSTRAINT "skills_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "admission_requirements" ADD CONSTRAINT "admission_requirements_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "faq" ADD CONSTRAINT "faq_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_careers" ADD CONSTRAINT "program_careers_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_careers" ADD CONSTRAINT "program_careers_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_chunks" ADD CONSTRAINT "program_chunks_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_skills" ADD CONSTRAINT "program_skills_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_skills" ADD CONSTRAINT "program_skills_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programs" ADD CONSTRAINT "programs_faculty_id_faculties_id_fk" FOREIGN KEY ("faculty_id") REFERENCES "public"."faculties"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "admission_program_year_exam_idx" ON "admission_requirements" USING btree ("program_id","year","exam");--> statement-breakpoint
CREATE INDEX "admission_year_exam_idx" ON "admission_requirements" USING btree ("year","exam");--> statement-breakpoint
CREATE INDEX "courses_program_idx" ON "courses" USING btree ("program_id");--> statement-breakpoint
CREATE INDEX "faq_program_idx" ON "faq" USING btree ("program_id");--> statement-breakpoint
CREATE INDEX "program_careers_career_idx" ON "program_careers" USING btree ("career_id");--> statement-breakpoint
CREATE UNIQUE INDEX "program_chunks_position_idx" ON "program_chunks" USING btree ("program_id","section","language","chunk_index");--> statement-breakpoint
CREATE INDEX "program_chunks_language_idx" ON "program_chunks" USING btree ("language");--> statement-breakpoint
CREATE INDEX "program_chunks_search_idx" ON "program_chunks" USING gin ("search_vector");--> statement-breakpoint
CREATE INDEX "program_chunks_embedding_idx" ON "program_chunks" USING hnsw ("embedding" vector_cosine_ops);--> statement-breakpoint
CREATE INDEX "program_skills_skill_idx" ON "program_skills" USING btree ("skill_id");--> statement-breakpoint
CREATE INDEX "programs_university_idx" ON "programs" USING btree ("university");--> statement-breakpoint
CREATE INDEX "programs_degree_idx" ON "programs" USING btree ("degree_level");--> statement-breakpoint
CREATE INDEX "programs_faculty_idx" ON "programs" USING btree ("faculty_id");--> statement-breakpoint
CREATE INDEX "programs_instruction_lang_idx" ON "programs" USING gin ("instruction_languages");