import {
  pgTable,
  serial,
  integer,
  text,
  jsonb,
  boolean,
  date,
  numeric,
  timestamp,
  vector,
  index,
  uniqueIndex,
  primaryKey,
  customType,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { EMBEDDING_DIMENSIONS } from "@/features/rag/config";
import { tsvector } from "@/features/rag/db/schema";

// These tables live in the RAG (vector) database, next to rag_documents /
// rag_chunks — not in the app database — because the eligibility filter and
// the vector search must run as one SQL query joined on program_id, and
// Postgres can't join across two databases. Program data is public catalogue
// data, so nothing here refers to app users.

// Text in several languages, e.g. { en: "Computer Science", ru: "...", kk: "..." }.
// A missing language just means we don't have that translation yet.
export type LocalizedText = Partial<Record<"en" | "ru" | "kk", string>>;

// Postgres type holding a text-search configuration name ('english', 'russian',
// 'simple'). Storing it per chunk lets one generated column stem each chunk
// in its own language.
const regconfig = customType<{ data: string }>({ dataType: () => "regconfig" });

// Every row that holds university facts records where they came from and
// when, plus whether it's made-up demo data. Shared column set:
const provenance = {
  sourceUrl: text("source_url"), // URL or document reference; null only for demo rows
  collectedAt: date("collected_at"), // when the fact was collected/checked
  isDemo: boolean("is_demo").notNull().default(false),
};

export const faculties = pgTable("faculties", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  university: text("university").notNull(),
  name: jsonb("name").$type<LocalizedText>().notNull(),
  ...provenance,
});

export const programs = pgTable(
  "programs",
  {
    id: serial("id").primaryKey(),
    // Stable id from the data file name, e.g. "kaznu-6b06102-computer-science".
    slug: text("slug").notNull().unique(),
    university: text("university").notNull(),
    // National classifier code if the university publishes one (Kazakhstan: "6B06102").
    code: text("code"),
    facultyId: integer("faculty_id").references(() => faculties.id, { onDelete: "set null" }),
    degreeLevel: text("degree_level").notNull(), // bachelor | master | doctoral
    name: jsonb("name").$type<LocalizedText>().notNull(),
    // ISCED-F 2013 broad/narrow field code (UNESCO), e.g. "0613" — lets programs
    // from different universities be compared on a shared classification.
    iscedField: text("isced_field"),
    // Languages the program is *taught* in (eligibility filter), not the
    // languages its description is written in.
    instructionLanguages: text("instruction_languages").array().notNull().default(sql`'{}'::text[]`),
    durationYears: numeric("duration_years"),
    credits: integer("credits"),
    // SHA-256 of the source data file + embedding model: re-ingesting an
    // unchanged program is a no-op.
    contentHash: text("content_hash").notNull(),
    ...provenance,
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [
    index("programs_university_idx").on(t.university),
    index("programs_degree_idx").on(t.degreeLevel),
    index("programs_faculty_idx").on(t.facultyId),
    index("programs_instruction_lang_idx").using("gin", t.instructionLanguages),
  ]
);

// One row per program per intake year per exam. The exam model is generic:
// `subjectCombinations` lists the accepted sets of profile subjects (any one
// set qualifies), e.g. [["math","informatics"], ["math","physics"]].
export const admissionRequirements = pgTable(
  "admission_requirements",
  {
    id: serial("id").primaryKey(),
    programId: integer("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    exam: text("exam").notNull(), // e.g. "UNT"
    // State-grant and paid places can have different minimum scores.
    track: text("track").notNull().default("any"), // grant | paid | any
    subjectCombinations: jsonb("subject_combinations").$type<string[][]>().notNull().default([]),
    minTotalScore: integer("min_total_score"), // null = unknown, not "no minimum"
    minSubjectScores: jsonb("min_subject_scores").$type<Record<string, number>>(),
    notes: text("notes"),
    ...provenance,
  },
  (t) => [
    uniqueIndex("admission_program_year_exam_track_idx").on(t.programId, t.year, t.exam, t.track),
    index("admission_year_exam_idx").on(t.year, t.exam),
  ]
);

export const courses = pgTable(
  "courses",
  {
    id: serial("id").primaryKey(),
    programId: integer("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    name: jsonb("name").$type<LocalizedText>().notNull(),
    semester: integer("semester"),
    credits: integer("credits"),
    ...provenance,
  },
  (t) => [index("courses_program_idx").on(t.programId)]
);

// Careers and skills are shared across programs (and universities). Codes
// point at public reference taxonomies: O*NET-SOC, ESCO, ISCO-08.
export const careers = pgTable("careers", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: jsonb("name").$type<LocalizedText>().notNull(),
  onetCode: text("onet_code"),
  escoUri: text("esco_uri"),
  iscoCode: text("isco_code"),
  ...provenance,
});

export const skills = pgTable("skills", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: jsonb("name").$type<LocalizedText>().notNull(),
  escoUri: text("esco_uri"),
  ...provenance,
});

export const programCareers = pgTable(
  "program_careers",
  {
    programId: integer("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    careerId: integer("career_id")
      .notNull()
      .references(() => careers.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.programId, t.careerId] }), index("program_careers_career_idx").on(t.careerId)]
);

export const programSkills = pgTable(
  "program_skills",
  {
    programId: integer("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    skillId: integer("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.programId, t.skillId] }), index("program_skills_skill_idx").on(t.skillId)]
);

export const faq = pgTable(
  "faq",
  {
    id: serial("id").primaryKey(),
    // null = a general admissions question, not about one program.
    programId: integer("program_id").references(() => programs.id, { onDelete: "cascade" }),
    university: text("university").notNull(),
    language: text("language").notNull(),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    ...provenance,
  },
  (t) => [index("faq_program_idx").on(t.programId)]
);

// Searchable text for the recommender: each program's sections, split into
// chunks, one language per chunk. Same indexing as rag_chunks (HNSW cosine +
// GIN full-text), but the full-text column stems each chunk in its own language.
export const programChunks = pgTable(
  "program_chunks",
  {
    id: serial("id").primaryKey(),
    programId: integer("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    section: text("section").notNull(), // overview | requirements | curriculum | careers | faq
    language: text("language").notNull(), // en | ru | kk
    chunkIndex: integer("chunk_index").notNull(),
    content: text("content").notNull(),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
    embeddingModel: text("embedding_model").notNull(),
    ftsConfig: regconfig("fts_config").notNull(),
    searchVector: tsvector("search_vector")
      .notNull()
      .generatedAlwaysAs(sql.raw(`to_tsvector(fts_config, content)`)),
    ...provenance,
  },
  (t) => [
    uniqueIndex("program_chunks_position_idx").on(t.programId, t.section, t.language, t.chunkIndex),
    index("program_chunks_language_idx").on(t.language),
    index("program_chunks_search_idx").using("gin", t.searchVector),
    index("program_chunks_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops")),
  ]
);

// Anonymous, consent-only log of recommendation questions, for improving the
// eval set. Deliberately NO user id, IP, name or exact time (date only), and
// e-mails/phone numbers are scrubbed from the text before it is stored.
// Rows older than MAJORS_LOG_RETENTION_DAYS are deleted automatically.
export const recommendationLogs = pgTable(
  "recommendation_logs",
  {
    id: serial("id").primaryKey(),
    createdOn: date("created_on").notNull(),
    language: text("language").notNull(),
    question: text("question").notNull(),
    status: text("status").notNull(),
    recommended: text("recommended").array().notNull().default(sql`'{}'::text[]`),
    explainedBy: text("explained_by").notNull(),
  },
  (t) => [index("recommendation_logs_created_idx").on(t.createdOn)]
);
