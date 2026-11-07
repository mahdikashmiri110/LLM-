import type { Language } from "./config";

// Admission exams the recommender understands. Each exam lists the profile
// subjects a student can pick and the score scale, so the questionnaire and
// the eligibility check share one vocabulary with the data files
// (admission[].subjectCombinations uses these codes).
//
// Adding another country's exam = add an entry here; no other code changes.
export type ExamDefinition = {
  name: Record<Language, string>;
  maxTotalScore: number;
  maxSubjectScore: number; // per profile subject
  subjects: Record<string, Record<Language, string>>;
};

export const EXAMS: Record<string, ExamDefinition> = {
  // Kazakhstan's Unified National Testing (ЕНТ / ҰБТ). Max 140 in total
  // (newtimes.kz, 2025); each of the two profile subjects is worth up to 50.
  // Subject list checked against the official profile subjects on
  // testcenter.kz ("Формат тестирования", page_id=15074) on 2026-11-08:
  // math, physics, informatics, geography, biology, chemistry,
  // foreign_language, world_history, law ("Основы права"), Kazakh/Russian
  // language + Kazakh/Russian literature (one pair, either language), and
  // creative exams. Group → subject pairs: data/reference/unt-subject-groups.json.
  UNT: {
    name: { en: "UNT", ru: "ЕНТ", kk: "ҰБТ" },
    maxTotalScore: 140,
    maxSubjectScore: 50,
    subjects: {
      math: { en: "Mathematics", ru: "Математика", kk: "Математика" },
      physics: { en: "Physics", ru: "Физика", kk: "Физика" },
      chemistry: { en: "Chemistry", ru: "Химия", kk: "Химия" },
      biology: { en: "Biology", ru: "Биология", kk: "Биология" },
      geography: { en: "Geography", ru: "География", kk: "География" },
      informatics: { en: "Informatics", ru: "Информатика", kk: "Информатика" },
      world_history: { en: "World History", ru: "Всемирная история", kk: "Дүниежүзі тарихы" },
      law: { en: "Fundamentals of Law", ru: "Основы права", kk: "Құқық негіздері" },
      foreign_language: { en: "Foreign Language", ru: "Иностранный язык", kk: "Шет тілі" },
      kazakh_language: { en: "Kazakh Language", ru: "Казахский язык", kk: "Қазақ тілі" },
      kazakh_literature: { en: "Kazakh Literature", ru: "Казахская литература", kk: "Қазақ әдебиеті" },
      russian_language: { en: "Russian Language", ru: "Русский язык", kk: "Орыс тілі" },
      russian_literature: { en: "Russian Literature", ru: "Русская литература", kk: "Орыс әдебиеті" },
      creative_exam: { en: "Creative Exam", ru: "Творческий экзамен", kk: "Шығармашылық емтихан" },
    },
  },
};

export function subjectName(exam: string, code: string, lang: Language): string {
  return EXAMS[exam]?.subjects[code]?.[lang] ?? code;
}
