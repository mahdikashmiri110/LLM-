import { z } from "zod";
import { ADMISSION_EXAM, DEGREE_LEVELS, SUPPORTED_LANGUAGES } from "./config";
import { EXAMS } from "./subjects";

// What a student tells the recommender. Deliberately no name, e-mail or ID:
// the recommender doesn't need to know who is asking (see plan.md, safety).
// Length caps keep prompts small and stop abuse of the LLM call.

const freeText = (max: number) => z.string().trim().max(max).default("");

export const studentProfileSchema = z
  .object({
    degreeLevel: z.enum(DEGREE_LEVELS).default("bachelor"),
    // Exam results: optional — without them eligibility is "unknown", not "fail".
    exam: z
      .object({
        name: z.string().default(ADMISSION_EXAM),
        totalScore: z.number().int().nonnegative().nullable().default(null),
        // Profile subjects the student took, with scores (score may be unknown).
        subjects: z.record(z.string(), z.number().nonnegative().nullable()).default({}),
      })
      .default({ name: ADMISSION_EXAM, totalScore: null, subjects: {} }),
    // Places the student is applying for.
    track: z.enum(["grant", "paid", "any"]).default("any"),
    // Language the student wants to *study* in (filter). null = any.
    instructionLanguage: z.enum(SUPPORTED_LANGUAGES).nullable().default(null),
    // Language for the answer. null = detect from what the student wrote.
    answerLanguage: z.enum(SUPPORTED_LANGUAGES).nullable().default(null),
    interests: freeText(500),
    strengths: freeText(500),
    goals: freeText(500),
  })
  .strict()
  .superRefine((p, ctx) => {
    const exam = EXAMS[p.exam.name];
    if (!exam) {
      ctx.addIssue({ code: "custom", path: ["exam", "name"], message: `unknown exam "${p.exam.name}"` });
      return;
    }
    if (p.exam.totalScore !== null && p.exam.totalScore > exam.maxTotalScore) {
      ctx.addIssue({ code: "custom", path: ["exam", "totalScore"], message: `must be at most ${exam.maxTotalScore}` });
    }
    for (const [code, score] of Object.entries(p.exam.subjects)) {
      if (!exam.subjects[code]) ctx.addIssue({ code: "custom", path: ["exam", "subjects", code], message: "unknown subject" });
      else if (score !== null && score > exam.maxSubjectScore)
        ctx.addIssue({ code: "custom", path: ["exam", "subjects", code], message: `must be at most ${exam.maxSubjectScore}` });
    }
  });

export const recommendRequestSchema = z
  .object({
    profile: studentProfileSchema,
    question: freeText(1000),
    // Opt-in: may the (anonymous) question be logged to improve the system?
    consentToLog: z.boolean().default(false),
  })
  .strict();

export type StudentProfile = z.output<typeof studentProfileSchema>;
export type RecommendRequest = z.input<typeof recommendRequestSchema>;
