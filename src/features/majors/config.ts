// Settings for the major recommender. Everything university-specific comes
// from env (or from the data files in data/programs/), so pointing this at a
// different university means new data + env values, not code changes.

// Languages students may write in, and that program text may be stored in.
export const SUPPORTED_LANGUAGES = ["en", "ru", "kk"] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

// Postgres full-text configs per language. Postgres ships stemmers for English
// and Russian but not Kazakh, so Kazakh uses `simple` (lower-casing only, no
// stemming) — vector search does most of the work for Kazakh text.
export const FULL_TEXT_CONFIG: Record<Language, string> = {
  en: "english",
  ru: "russian",
  kk: "simple",
};

export const UNIVERSITY = {
  // Short code stored on every program row (e.g. "kaznu"); lets one database
  // hold several universities later without mixing them up.
  code: process.env.MAJORS_UNIVERSITY_CODE ?? "demo-university",
  name: process.env.MAJORS_UNIVERSITY_NAME ?? "Demo University",
  website: process.env.MAJORS_UNIVERSITY_URL ?? "",
};

// Which admission exam the eligibility filter checks (e.g. "UNT" — Kazakhstan's
// Unified National Testing), and for which intake year.
export const ADMISSION_EXAM = process.env.MAJORS_ADMISSION_EXAM ?? "UNT";
export const ADMISSION_YEAR = Number(process.env.MAJORS_ADMISSION_YEAR ?? new Date().getFullYear());

export const DEGREE_LEVELS = ["bachelor", "master", "doctoral"] as const;
export type DegreeLevel = (typeof DEGREE_LEVELS)[number];

// Sections a program file is split into before chunking. Each chunk starts
// with the program name so a chunk read alone still says what it's about.
// "outcomes" = what graduates can do (many catalogues publish this as a
// "graduate model" / learning outcomes list).
export const PROGRAM_SECTIONS = ["overview", "outcomes", "requirements", "curriculum", "careers", "faq"] as const;
export type ProgramSection = (typeof PROGRAM_SECTIONS)[number];
