import { lt } from "drizzle-orm";
import { getRagDb } from "@/features/rag/db";
import { recommendationLogs } from "./db/schema";
import type { RecommendResult } from "./recommend";

const ENABLED = process.env.MAJORS_LOG_QUESTIONS !== "false";
const RETENTION_DAYS = Number(process.env.MAJORS_LOG_RETENTION_DAYS ?? 180);

// Things a student might type that identify them. Replaced, not stored.
const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}/gu;
const PHONE = /\+?\d[\d\s()-]{7,}\d/g;
const LONG_NUMBER = /\b\d{9,}\b/g; // e.g. national ID (IIN is 12 digits)

export function scrub(text: string): string {
  return text.replace(EMAIL, "[email]").replace(PHONE, "[phone]").replace(LONG_NUMBER, "[number]");
}

const localDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * Stores the question (scrubbed), its language and what was recommended —
 * only when the student ticked the consent box and logging is enabled. No
 * user id, IP or time of day is stored, so a row can't be traced back to a
 * student. Never throws: logging must not break a recommendation.
 */
export async function logRecommendation(consent: boolean, question: string, result: RecommendResult): Promise<void> {
  if (!ENABLED || !consent || !question.trim()) return;
  try {
    const db = getRagDb();
    const today = new Date();
    await db.insert(recommendationLogs).values({
      createdOn: localDate(today),
      language: result.language,
      question: scrub(question.trim()),
      status: result.status,
      recommended: result.recommendations.map((p) => p.slug),
      explainedBy: result.explainedBy,
    });
    const cutoff = new Date(today.getTime() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
    await db.delete(recommendationLogs).where(lt(recommendationLogs.createdOn, localDate(cutoff)));
  } catch (e) {
    console.error("Major recommender: could not write the anonymous question log", e);
  }
}
