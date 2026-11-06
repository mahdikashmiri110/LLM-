// UI text for the major recommender page in the three supported languages.
// (Recommendation reasons and notices come localized from the API.)
import type { Language } from "@/features/majors";

export const STRINGS = {
  title: { en: "Find a major", ru: "Подбор специальности", kk: "Мамандық таңдау" },
  intro: {
    en: "Tell us about yourself and we'll suggest study programs from {university}, with the sources behind each suggestion.",
    ru: "Расскажите о себе, и мы предложим образовательные программы {university} с указанием источников для каждой рекомендации.",
    kk: "Өзіңіз туралы айтыңыз, біз {university} білім беру бағдарламаларын әр ұсыныстың дереккөздерімен бірге ұсынамыз.",
  },
  disclaimer: {
    en: "This is guidance, not an official admission decision. Check every requirement with the university's admissions office.",
    ru: "Это рекомендация, а не официальное решение о приёме. Проверяйте все требования в приёмной комиссии университета.",
    kk: "Бұл ұсыныс қана, ресми қабылдау шешімі емес. Барлық талаптарды университеттің қабылдау комиссиясынан тексеріңіз.",
  },
  language: { en: "Language", ru: "Язык", kk: "Тіл" },
  examSection: { en: "Exam results (optional)", ru: "Результаты экзамена (необязательно)", kk: "Емтихан нәтижелері (міндетті емес)" },
  totalScore: { en: "{exam} total score (max {max})", ru: "Общий балл {exam} (макс. {max})", kk: "{exam} жалпы балы (ең көбі {max})" },
  subject: { en: "Profile subject {n}", ru: "Профильный предмет {n}", kk: "Бейіндік пән {n}" },
  subjectScore: { en: "Score (max {max})", ru: "Балл (макс. {max})", kk: "Балл (ең көбі {max})" },
  none: { en: "— none —", ru: "— не выбрано —", kk: "— таңдалмаған —" },
  track: { en: "Places", ru: "Места", kk: "Орындар" },
  trackAny: { en: "Grant or paid", ru: "Грант или платное", kk: "Грант немесе ақылы" },
  trackGrant: { en: "State grant", ru: "Государственный грант", kk: "Мемлекеттік грант" },
  trackPaid: { en: "Paid", ru: "Платное", kk: "Ақылы" },
  studyLanguage: { en: "Language of study", ru: "Язык обучения", kk: "Оқу тілі" },
  anyLanguage: { en: "Any", ru: "Любой", kk: "Кез келген" },
  aboutSection: { en: "About you", ru: "О вас", kk: "Сіз туралы" },
  interests: { en: "Interests", ru: "Интересы", kk: "Қызығушылықтар" },
  interestsHint: { en: "e.g. programming, biology, helping people", ru: "например, программирование, биология, помощь людям", kk: "мысалы, бағдарламалау, биология, адамдарға көмектесу" },
  strengths: { en: "Strengths", ru: "Сильные стороны", kk: "Күшті жақтар" },
  strengthsHint: { en: "e.g. good at math, like writing", ru: "например, хорошо знаю математику, люблю писать", kk: "мысалы, математиканы жақсы білемін, жазғанды ұнатамын" },
  goals: { en: "Goals", ru: "Цели", kk: "Мақсаттар" },
  goalsHint: { en: "e.g. become a doctor, work in IT", ru: "например, стать врачом, работать в IT", kk: "мысалы, дәрігер болу, IT саласында жұмыс істеу" },
  question: { en: "Your question (optional)", ru: "Ваш вопрос (необязательно)", kk: "Сұрағыңыз (міндетті емес)" },
  questionHint: { en: "e.g. Which program has the most AI?", ru: "например, в какой программе больше всего ИИ?", kk: "мысалы, қай бағдарламада ЖИ көбірек?" },
  consent: {
    en: "Allow my question to be saved anonymously (no name or account) to improve the recommender.",
    ru: "Разрешаю анонимно сохранить мой вопрос (без имени и аккаунта) для улучшения сервиса.",
    kk: "Сервисті жақсарту үшін сұрағымды анонимді түрде (атымсыз және аккаунтсыз) сақтауға рұқсат беремін.",
  },
  aiPrivacy: {
    en: "If AI explanations are turned on, your answers (never your name or account) are sent to an external AI service to write the explanation.",
    ru: "Если включены объяснения ИИ, ваши ответы (без имени и аккаунта) отправляются внешнему ИИ-сервису для составления объяснения.",
    kk: "ЖИ түсіндірмелері қосулы болса, жауаптарыңыз (атыңыз бен аккаунтыңызсыз) түсіндірме жазу үшін сыртқы ЖИ қызметіне жіберіледі.",
  },
  submit: { en: "Get recommendations", ru: "Получить рекомендации", kk: "Ұсыныстар алу" },
  submitting: { en: "Matching…", ru: "Подбираем…", kk: "Іріктеуде…" },
  results: { en: "Recommended programs", ru: "Рекомендуемые программы", kk: "Ұсынылған бағдарламалар" },
  whyNot: { en: "Close matches you can't apply to now", ru: "Близкие варианты, на которые сейчас нельзя поступить", kk: "Қазір түсуге болмайтын жақын нұсқалар" },
  answer: { en: "Answer to your question", ru: "Ответ на ваш вопрос", kk: "Сұрағыңызға жауап" },
  sources: { en: "Sources", ru: "Источники", kk: "Дереккөздер" },
  collected: { en: "collected", ru: "собрано", kk: "жиналған" },
  demo: { en: "DEMO DATA", ru: "ДЕМО-ДАННЫЕ", kk: "ДЕМО-ДЕРЕКТЕР" },
  eligible: { en: "Requirements met", ru: "Требования выполнены", kk: "Талаптар орындалды" },
  unknown: { en: "Check requirements", ru: "Проверьте требования", kk: "Талаптарды тексеріңіз" },
  ineligible: { en: "Not eligible", ru: "Нельзя поступить", kk: "Түсуге болмайды" },
  faculty: { en: "Faculty", ru: "Факультет", kk: "Факультет" },
  weaker: { en: "Weaker match", ru: "Менее подходящий вариант", kk: "Әлсіздеу сәйкестік" },
  quotedNote: {
    en: "Reasons are quoted directly from the program descriptions.",
    ru: "Причины процитированы прямо из описаний программ.",
    kk: "Себептер бағдарлама сипаттамаларынан тікелей алынды.",
  },
  llmNote: {
    en: "Explanations were written by AI using only the numbered sources.",
    ru: "Объяснения написаны ИИ только на основе пронумерованных источников.",
    kk: "Түсіндірмелерді ЖИ тек нөмірленген дереккөздер негізінде жазды.",
  },
  error: { en: "Something went wrong.", ru: "Что-то пошло не так.", kk: "Бірдеңе дұрыс болмады." },
} satisfies Record<string, Record<Language, string>>;

export function s(key: keyof typeof STRINGS, lang: Language, vars: Record<string, string | number> = {}): string {
  return STRINGS[key][lang].replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}
