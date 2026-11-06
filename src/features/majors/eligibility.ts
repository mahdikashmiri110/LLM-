import { and, eq } from "drizzle-orm";
import { getRagDb } from "@/features/rag/db";
import { admissionRequirements, faculties, programs, type LocalizedText } from "./db/schema";
import { ADMISSION_YEAR, UNIVERSITY } from "./config";
import { EXAMS, subjectName } from "./subjects";
import type { Language } from "./config";
import type { StudentProfile } from "./profile";

export type EligibilityStatus = "eligible" | "unknown" | "ineligible";

// A reason is a code + values, turned into text in the answer language by
// describeReason — so the same check can explain itself in en/ru/kk.
export type Reason =
  | { code: "score_ok"; score: number; min: number; track: string }
  | { code: "score_low"; score: number; min: number; track: string }
  | { code: "score_missing"; min: number; track: string }
  | { code: "score_unpublished" }
  | { code: "no_admission_data"; year: number }
  | { code: "subjects_ok"; subjects: string[] }
  | { code: "subjects_mismatch"; options: string[][] }
  | { code: "subjects_missing"; options: string[][] }
  | { code: "subjects_unpublished" }
  | { code: "language_ok"; language: string }
  | { code: "language_mismatch"; wanted: string; offered: string[] }
  | { code: "language_unpublished" };

export type ProgramEligibility = {
  programId: number;
  slug: string;
  code: string | null;
  name: LocalizedText;
  faculty: LocalizedText | null;
  isDemo: boolean;
  status: EligibilityStatus;
  reasons: Reason[];
};

type Rule = typeof admissionRequirements.$inferSelect;

/**
 * Step 1 of a recommendation. SQL narrows the catalogue to this university,
 * degree level and the student's exam/year (the hard, structured part); the
 * per-rule checks below then explain *why* each program is or isn't open to
 * the student. Missing data never counts as a failure — it makes the result
 * "unknown", so the student is told to check instead of being wrongly
 * excluded.
 */
export async function checkEligibility(profile: StudentProfile): Promise<ProgramEligibility[]> {
  const db = getRagDb();
  const rows = await db
    .select({ program: programs, facultyName: faculties.name, rule: admissionRequirements })
    .from(programs)
    .leftJoin(faculties, eq(programs.facultyId, faculties.id))
    .leftJoin(
      admissionRequirements,
      and(
        eq(admissionRequirements.programId, programs.id),
        eq(admissionRequirements.year, ADMISSION_YEAR),
        eq(admissionRequirements.exam, profile.exam.name)
      )
    )
    .where(and(eq(programs.university, UNIVERSITY.code), eq(programs.degreeLevel, profile.degreeLevel)));

  // One row per (program, rule) — group the rules under their program.
  const byProgram = new Map<number, { program: (typeof rows)[number]["program"]; faculty: LocalizedText | null; rules: Rule[] }>();
  for (const row of rows) {
    const entry = byProgram.get(row.program.id) ?? { program: row.program, faculty: row.facultyName, rules: [] };
    if (row.rule) entry.rules.push(row.rule);
    byProgram.set(row.program.id, entry);
  }

  return [...byProgram.values()].map(({ program, faculty, rules }) => {
    const reasons = [...languageReasons(profile, program.instructionLanguages), ...admissionReasons(profile, rules)];
    return {
      programId: program.id,
      slug: program.slug,
      code: program.code,
      name: program.name,
      faculty,
      isDemo: program.isDemo,
      status: overallStatus(reasons),
      reasons,
    };
  });
}

function languageReasons(profile: StudentProfile, offered: string[]): Reason[] {
  if (!profile.instructionLanguage) return [];
  if (offered.length === 0) return [{ code: "language_unpublished" }];
  return offered.includes(profile.instructionLanguage)
    ? [{ code: "language_ok", language: profile.instructionLanguage }]
    : [{ code: "language_mismatch", wanted: profile.instructionLanguage, offered }];
}

function admissionReasons(profile: StudentProfile, allRules: Rule[]): Reason[] {
  // Rules for the places the student wants ("any" student → every rule).
  const rules = allRules.filter((r) => profile.track === "any" || r.track === profile.track || r.track === "any");
  if (rules.length === 0) return [{ code: "no_admission_data", year: ADMISSION_YEAR }];

  // The student qualifies if they meet at least one rule (e.g. paid even if not grant),
  // so evaluate every rule and report the most favourable one.
  const evaluated = rules.map((r) => ruleReasons(profile, r));
  const rank = (rs: Reason[]) => STATUS_RANK[overallStatus(rs)];
  return evaluated.sort((a, b) => rank(a) - rank(b))[0];
}

function ruleReasons(profile: StudentProfile, rule: Rule): Reason[] {
  const reasons: Reason[] = [];
  const total = profile.exam.totalScore;

  if (rule.minTotalScore === null) reasons.push({ code: "score_unpublished" });
  else if (total === null) reasons.push({ code: "score_missing", min: rule.minTotalScore, track: rule.track });
  else if (total >= rule.minTotalScore) reasons.push({ code: "score_ok", score: total, min: rule.minTotalScore, track: rule.track });
  else reasons.push({ code: "score_low", score: total, min: rule.minTotalScore, track: rule.track });

  const taken = Object.keys(profile.exam.subjects);
  if (rule.subjectCombinations.length === 0) reasons.push({ code: "subjects_unpublished" });
  else if (taken.length === 0) reasons.push({ code: "subjects_missing", options: rule.subjectCombinations });
  else {
    const match = rule.subjectCombinations.find((combo) =>
      combo.every((s) => taken.includes(s) && meetsSubjectMinimum(profile, rule, s))
    );
    reasons.push(match ? { code: "subjects_ok", subjects: match } : { code: "subjects_mismatch", options: rule.subjectCombinations });
  }
  return reasons;
}

function meetsSubjectMinimum(profile: StudentProfile, rule: Rule, subject: string): boolean {
  const min = rule.minSubjectScores?.[subject];
  const score = profile.exam.subjects[subject];
  // Unknown score or no minimum: don't fail the student on it.
  return min === undefined || score === null || score === undefined || score >= min;
}

const FAILS: Reason["code"][] = ["score_low", "subjects_mismatch", "language_mismatch"];
const UNKNOWNS: Reason["code"][] = [
  "score_missing",
  "score_unpublished",
  "no_admission_data",
  "subjects_missing",
  "subjects_unpublished",
  "language_unpublished",
];
const STATUS_RANK: Record<EligibilityStatus, number> = { eligible: 0, unknown: 1, ineligible: 2 };

function overallStatus(reasons: Reason[]): EligibilityStatus {
  if (reasons.some((r) => FAILS.includes(r.code))) return "ineligible";
  if (reasons.some((r) => UNKNOWNS.includes(r.code))) return "unknown";
  return "eligible";
}

// ---------------------------------------------------------------------------
// Reasons as text, in the answer language.

const TRACK: Record<string, Record<Language, string>> = {
  grant: { en: "state grant", ru: "грант", kk: "грант" },
  paid: { en: "paid places", ru: "платное отделение", kk: "ақылы бөлім" },
  any: { en: "all places", ru: "все места", kk: "барлық орындар" },
};
const LANGUAGE_NAMES: Record<string, Record<Language, string>> = {
  en: { en: "English", ru: "английский", kk: "ағылшын" },
  ru: { en: "Russian", ru: "русский", kk: "орыс" },
  kk: { en: "Kazakh", ru: "казахский", kk: "қазақ" },
};

export function describeReason(r: Reason, lang: Language, exam: string): string {
  const subj = (codes: string[]) => codes.map((c) => subjectName(exam, c, lang)).join(" + ");
  const opts = (options: string[][]) => options.map(subj).join(lang === "en" ? " or " : lang === "ru" ? " или " : " немесе ");
  const langName = (code: string) => LANGUAGE_NAMES[code]?.[lang] ?? code;
  const t = (en: string, ru: string, kk: string) => ({ en, ru, kk })[lang];
  const examName = EXAMS[exam]?.name ?? { en: exam, ru: exam, kk: exam };
  switch (r.code) {
    case "score_ok":
      return t(`Your score ${r.score} meets the minimum ${r.min} (${TRACK[r.track].en}).`, `Ваш балл ${r.score} не ниже минимального ${r.min} (${TRACK[r.track].ru}).`, `Сіздің балыңыз ${r.score} ең төменгі ${r.min} балдан кем емес (${TRACK[r.track].kk}).`);
    case "score_low":
      return t(`Your score ${r.score} is below the minimum ${r.min} (${TRACK[r.track].en}).`, `Ваш балл ${r.score} ниже минимального ${r.min} (${TRACK[r.track].ru}).`, `Сіздің балыңыз ${r.score} ең төменгі ${r.min} балдан төмен (${TRACK[r.track].kk}).`);
    case "score_missing":
      return t(`Minimum score is ${r.min} (${TRACK[r.track].en}); enter your score to check.`, `Минимальный балл ${r.min} (${TRACK[r.track].ru}); укажите свой балл для проверки.`, `Ең төменгі балл ${r.min} (${TRACK[r.track].kk}); тексеру үшін балыңызды енгізіңіз.`);
    case "score_unpublished":
      return t("The minimum score is not in our data.", "Минимального балла нет в наших данных.", "Ең төменгі балл біздің деректерде жоқ.");
    case "no_admission_data":
      return t(`No admission rules for ${r.year} in our data.`, `В наших данных нет правил приёма на ${r.year} год.`, `Біздің деректерде ${r.year} жылға қабылдау ережелері жоқ.`);
    case "subjects_ok":
      return t(`Your subjects fit: ${subj(r.subjects)}.`, `Ваши предметы подходят: ${subj(r.subjects)}.`, `Пәндеріңіз сәйкес: ${subj(r.subjects)}.`);
    case "subjects_mismatch":
      return t(`Required subjects: ${opts(r.options)}.`, `Требуемые предметы: ${opts(r.options)}.`, `Талап етілетін пәндер: ${opts(r.options)}.`);
    case "subjects_missing":
      return t(`Required subjects: ${opts(r.options)}; enter yours to check.`, `Требуемые предметы: ${opts(r.options)}; укажите свои для проверки.`, `Талап етілетін пәндер: ${opts(r.options)}; тексеру үшін өз пәндеріңізді енгізіңіз.`);
    case "subjects_unpublished":
      return t(`Required ${examName.en} subjects are not in our data yet — check with the admissions office.`, `Обязательных предметов ${examName.ru} пока нет в наших данных — уточните в приёмной комиссии.`, `Міндетті ${examName.kk} пәндері әзірге біздің деректерде жоқ — қабылдау комиссиясынан нақтылаңыз.`);
    case "language_ok":
      return t(`Taught in ${langName(r.language)}.`, `Обучение на языке: ${langName(r.language)}.`, `Оқыту тілі: ${langName(r.language)}.`);
    case "language_mismatch":
      return t(`Not taught in ${langName(r.wanted)} (offered: ${r.offered.map(langName).join(", ")}).`, `Не преподаётся на языке: ${langName(r.wanted)} (есть: ${r.offered.map(langName).join(", ")}).`, `${langName(r.wanted)} тілінде оқытылмайды (бар: ${r.offered.map(langName).join(", ")}).`);
    case "language_unpublished":
      return t("Language of instruction is not in our data.", "Языка обучения нет в наших данных.", "Оқыту тілі біздің деректерде жоқ.");
  }
}
