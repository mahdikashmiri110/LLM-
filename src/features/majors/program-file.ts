import { z } from "zod";
import { DEGREE_LEVELS, PROGRAM_SECTIONS, SUPPORTED_LANGUAGES } from "./config";

// The format of one file in data/programs/ — the single source of truth used
// by both `npm run majors:validate` and the ingest script. Human-readable
// version with an example: data/README.md.

const language = z.enum(SUPPORTED_LANGUAGES);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "use YYYY-MM-DD");
const url = z.string().url();

// { en?, ru?, kk? } with at least one language filled in.
const localized = z
  .object({ en: z.string().trim().min(1), ru: z.string().trim().min(1), kk: z.string().trim().min(1) })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, "needs text in at least one language");

// Facts must say where they came from — unless the whole record is demo data.
const provenance = {
  sourceUrl: url.nullable().default(null),
  collectedAt: isoDate.nullable().default(null),
  isDemo: z.boolean().default(false),
};
function requireSourceUnlessDemo(v: { sourceUrl: string | null; collectedAt: string | null; isDemo: boolean }) {
  return v.isDemo || (v.sourceUrl !== null && v.collectedAt !== null);
}
const SOURCE_MESSAGE = "real (non-demo) records need sourceUrl and collectedAt";

const subjectCode = z.string().regex(/^[a-z][a-z0-9_]*$/, "subject codes are lower_snake_case, e.g. math, informatics");

export const admissionSchema = z
  .object({
    year: z.number().int().min(2000).max(2100),
    exam: z.string().trim().min(1), // e.g. "UNT"
    // Which places the rule is for: state grant, paid places, or both.
    track: z.enum(["grant", "paid", "any"]).default("any"),
    // Accepted profile-subject sets — any one set qualifies. [] = not known yet.
    subjectCombinations: z.array(z.array(subjectCode).min(1)).default([]),
    minTotalScore: z.number().int().nonnegative().nullable().default(null), // null = unknown
    minSubjectScores: z.record(subjectCode, z.number().nonnegative()).nullable().default(null),
    notes: z.string().nullable().default(null),
    ...provenance,
  })
  .strict()
  .refine(requireSourceUnlessDemo, SOURCE_MESSAGE);

const linkedTerm = z
  .object({
    slug: z.string().regex(/^[a-z0-9-]+$/),
    name: localized,
    onetCode: z.string().nullable().default(null), // O*NET-SOC, e.g. "15-1252.00"
    escoUri: url.nullable().default(null),
    iscoCode: z.string().nullable().default(null), // ISCO-08, e.g. "2512"
    ...provenance,
  })
  .strict()
  .refine(requireSourceUnlessDemo, SOURCE_MESSAGE);

export const programFileSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9-]+$/, "lowercase letters, digits and dashes; must match the file name"),
    university: z.string().regex(/^[a-z0-9-]+$/),
    code: z.string().nullable().default(null),
    degreeLevel: z.enum(DEGREE_LEVELS),
    name: localized,
    faculty: z.object({ slug: z.string().regex(/^[a-z0-9-]+$/), name: localized }).strict().nullable().default(null),
    iscedField: z.string().regex(/^\d{2,4}$/, "ISCED-F 2013 code, e.g. 0613").nullable().default(null),
    instructionLanguages: z.array(z.string().min(2)).default([]), // languages the program is taught in
    durationYears: z.number().positive().nullable().default(null),
    credits: z.number().int().positive().nullable().default(null),
    isDemo: z.boolean().default(false),
    // Where the program's own texts came from (one per page/document/language).
    sources: z
      .array(z.object({ url, language: language.optional(), collectedAt: isoDate }).strict())
      .default([]),
    sections: z.partialRecord(z.enum(PROGRAM_SECTIONS), localized).default({}),
    admission: z.array(admissionSchema).default([]),
    courses: z
      .array(
        z
          .object({ name: localized, semester: z.number().int().positive().nullable().default(null), credits: z.number().int().positive().nullable().default(null), ...provenance })
          .strict()
          .refine(requireSourceUnlessDemo, SOURCE_MESSAGE)
      )
      .default([]),
    careers: z.array(linkedTerm).default([]),
    skills: z.array(linkedTerm).default([]),
    faq: z
      .array(
        z
          .object({ language, question: z.string().trim().min(1), answer: z.string().trim().min(1), ...provenance })
          .strict()
          .refine(requireSourceUnlessDemo, SOURCE_MESSAGE)
      )
      .default([]),
  })
  .strict()
  .refine((p) => p.isDemo || p.sources.length > 0, { message: "real (non-demo) programs need at least one source", path: ["sources"] });

export type ProgramFile = z.output<typeof programFileSchema>;
