// Labelled student cases for the major recommender (npm run majors:eval).
//
// Labels widened 2026-11-29 when 33 programs were added (20 -> 53). Rule,
// applied to all 50 cases: a new program becomes an accepted answer only if
// its name directly names the case's subject (Genetics for "genes", Physics
// and Astronomy for physics...). Near misses stay strict: "become a doctor"
// still accepts Medicine only, not Nursing or Dentistry.
//
// ALL CASES ARE SYNTHETIC: written by the developer to resemble real student
// input, not collected from students. Replace/extend with real (anonymised,
// consented) questions once logging is on — they will say more than these.
//
// Each case is fixed to a split:
//   tune — used to choose weights/thresholds (keyword weight, evidence
//          threshold, relative margin). Look at these as much as you like.
//   test — only used to REPORT the chosen settings. Never tune on it; if you
//          change settings because of a test result, the test number stops
//          meaning anything (that's the overfitting from the RAG report).
import type { RecommendRequest } from "../profile";

export type CaseGroup =
  | "paraphrase-en"
  | "paraphrase-ru"
  | "paraphrase-kk"
  | "exact-term"
  | "mixed-language"
  | "question-only"
  | "ineligible"
  | "partial-ineligible"
  | "out-of-scope"
  | "needs-info";

export type EvalCase = {
  id: string;
  split: "tune" | "test";
  group: CaseGroup;
  synthetic: true;
  input: RecommendRequest;
  // Ranking cases: any of these at #1 counts as a top-1 hit (first = best answer).
  expected?: string[];
  // Status cases (ineligible / out-of-scope / needs-info): the status we want.
  expectedStatus?: "ok" | "no_eligible" | "no_evidence" | "needs_more_info";
  // Ineligible cases: this program must NOT be recommended (it may be in whyNot).
  mustNotRecommend?: string;
  // "partial-ineligible" cases: every recommendation must be one of these.
  // [] = nothing open is relevant, so the right answer is no_eligible.
  allowedRecommendations?: string[];
};

const P = {
  ir: "kaznu-6b03104-international-relations",
  psych: "kaznu-6b03107-psychology",
  journ: "kaznu-6b03201-journalism",
  mgmt: "kaznu-6b04102-management",
  econ: "kaznu-6b04103-economics",
  fin: "kaznu-6b04106-finance",
  intlaw: "kaznu-6b04201-international-law",
  law: "kaznu-6b04205-jurisprudence",
  bio: "kaznu-6b05102-biology",
  biotech: "kaznu-6b05103-biotechnology",
  eco: "kaznu-6b05202-ecology",
  chem: "kaznu-6b05301-chemistry",
  phys: "kaznu-6b05304-physics",
  math: "kaznu-6b05402-mathematics",
  is: "kaznu-6b06102-information-systems",
  cs: "kaznu-6b06104-computer-science",
  ds: "kaznu-6b06107-data-science",
  ai: "kaznu-6b06109-artificial-intelligence",
  se: "kaznu-6b06110-software-engineering",
  med: "kaznu-6b10114-medicine",
  // Added with the 33 new programs (2026-11-29).
  ce: "kaznu-6b06103-computer-engineering",
  genetics: "kaznu-6b05105-genetics",
  micro: "kaznu-6b05107-microbiology",
  physAstro: "kaznu-6b05306-physics-and-astronomy",
  nuclear: "kaznu-6b05315-nuclear-physics",
  applMath: "kaznu-6b05405-applied-mathematics",
  mathModel: "kaznu-6b06105-mathematical-and-computer-modelling",
  polsci: "kaznu-6b03106-political-science",
  chemEng: "kaznu-6b07102-chemical-engineering",
  worldEcon: "kaznu-6b04104-world-economy",
  nursing: "kaznu-6b10101-nursing",
  pharmacy: "kaznu-6b10102-pharmacy",
  biomed: "kaznu-6b05108-biomedicine",
};
const IT = [P.cs, P.se, P.is, P.ai, P.ds, P.ce];

// A high enough score for every program in the data (max published minimum is 110).
const exam = (totalScore: number | null = 125) => ({ name: "UNT", totalScore, subjects: {} });
const profile = (p: { interests?: string; strengths?: string; goals?: string; totalScore?: number | null }) => ({
  exam: exam(p.totalScore === undefined ? 125 : p.totalScore),
  interests: p.interests ?? "",
  strengths: p.strengths ?? "",
  goals: p.goals ?? "",
});

type Draft = Omit<EvalCase, "synthetic">;
const cases: Draft[] = [
  // --- Paraphrase, English: describes interests without naming the program.
  { id: "en-1", split: "tune", group: "paraphrase-en", expected: [P.med], input: { profile: profile({ interests: "I want to treat sick people and work in a hospital", goals: "become a doctor" }) } },
  { id: "en-2", split: "test", group: "paraphrase-en", expected: [P.law, P.intlaw], input: { profile: profile({ interests: "courts, legal rights, defending people", goals: "work as a lawyer" }) } },
  { id: "en-3", split: "tune", group: "paraphrase-en", expected: [P.journ], input: { profile: profile({ interests: "writing news stories and interviewing people", goals: "work for a TV channel or news website" }) } },
  { id: "en-4", split: "test", group: "paraphrase-en", expected: [P.psych], input: { profile: profile({ interests: "why people behave the way they do, emotions, the human mind", goals: "help people with their mental problems" }) } },
  { id: "en-5", split: "tune", group: "paraphrase-en", expected: [P.eco, P.bio], input: { profile: profile({ interests: "protecting nature, pollution, climate", goals: "work in environmental protection" }) } },
  { id: "en-6", split: "test", group: "paraphrase-en", expected: [P.fin, P.econ], input: { profile: profile({ interests: "banks, investments, the stock market", goals: "manage money for a company" }) } },
  { id: "en-7", split: "tune", group: "paraphrase-en", expected: IT, input: { profile: profile({ interests: "building apps and websites, coding", strengths: "logical thinking" }) } },
  { id: "en-8", split: "test", group: "paraphrase-en", expected: [P.bio, P.biotech, P.genetics], input: { profile: profile({ interests: "studying genes and living things in a laboratory" }) } },

  // --- Paraphrase, Russian.
  { id: "ru-1", split: "tune", group: "paraphrase-ru", expected: [P.med], input: { profile: profile({ interests: "хочу лечить людей", goals: "стать врачом и работать в больнице" }) } },
  { id: "ru-2", split: "test", group: "paraphrase-ru", expected: [P.law, P.intlaw], input: { profile: profile({ interests: "законы, суды, права человека", goals: "стать юристом или судьёй" }) } },
  { id: "ru-3", split: "tune", group: "paraphrase-ru", expected: [P.ir, P.intlaw, P.polsci], input: { profile: profile({ interests: "политика между странами, дипломатия", goals: "работать в посольстве" }) } },
  { id: "ru-4", split: "test", group: "paraphrase-ru", expected: [P.chem, P.chemEng], input: { profile: profile({ interests: "химические реакции, опыты с веществами", strengths: "люблю химию" }) } },
  { id: "ru-5", split: "tune", group: "paraphrase-ru", expected: [P.mgmt, P.econ], input: { profile: profile({ interests: "руководить командой, бизнес", goals: "открыть свою компанию и управлять ей" }) } },
  { id: "ru-6", split: "test", group: "paraphrase-ru", expected: [P.phys, P.physAstro, P.nuclear], input: { profile: profile({ interests: "законы природы, движение, энергия, эксперименты в физике" }) } },
  { id: "ru-7", split: "tune", group: "paraphrase-ru", expected: [P.ai, P.ds, P.cs], input: { profile: profile({ interests: "нейросети и машинное обучение", goals: "создавать умные системы" }) } },
  { id: "ru-8", split: "test", group: "paraphrase-ru", expected: [P.math, P.applMath, P.mathModel], input: { profile: profile({ interests: "решать сложные задачи, доказательства, формулы", strengths: "олимпиады по математике" }) } },

  // --- Paraphrase, Kazakh.
  { id: "kk-1", split: "tune", group: "paraphrase-kk", expected: [P.med], input: { profile: profile({ interests: "адамдарды емдегім келеді", goals: "ауруханада дәрігер болып жұмыс істеу" }) } },
  { id: "kk-2", split: "test", group: "paraphrase-kk", expected: [P.law, P.intlaw], input: { profile: profile({ interests: "заңдар мен сот жүйесі", goals: "заңгер болғым келеді" }) } },
  { id: "kk-3", split: "tune", group: "paraphrase-kk", expected: [P.journ], input: { profile: profile({ interests: "жаңалықтар жазу, сұхбат алу", goals: "теледидарда жұмыс істеу" }) } },
  { id: "kk-4", split: "test", group: "paraphrase-kk", expected: IT, input: { profile: profile({ interests: "бағдарламалау, қосымшалар жасау", strengths: "логикалық ойлау" }) } },
  { id: "kk-5", split: "tune", group: "paraphrase-kk", expected: [P.eco, P.bio], input: { profile: profile({ interests: "табиғатты қорғау, қоршаған орта", goals: "экологиялық мәселелерді шешу" }) } },
  { id: "kk-6", split: "test", group: "paraphrase-kk", expected: [P.psych], input: { profile: profile({ interests: "адамның мінез-құлқы мен эмоциялары", goals: "адамдарға психологиялық көмек көрсету" }) } },
  { id: "kk-7", split: "tune", group: "paraphrase-kk", expected: [P.fin, P.econ], input: { profile: profile({ interests: "банктер, ақша, инвестиция" }) } },
  { id: "kk-8", split: "test", group: "paraphrase-kk", expected: [P.biotech, P.bio, P.micro, P.genetics], input: { profile: profile({ interests: "микроағзалар мен гендік инженерия, зертханалық зерттеулер" }) } },

  // --- Exact terms: program names, codes and distinctive words.
  { id: "exact-1", split: "tune", group: "exact-term", expected: [P.ds], input: { profile: profile({ interests: "Data Science" }) } },
  { id: "exact-2", split: "test", group: "exact-term", expected: [P.med], input: { profile: profile({}), question: "What is 6B10114?" } },
  { id: "exact-3", split: "tune", group: "exact-term", expected: [P.journ], input: { profile: profile({ interests: "журналистика" }) } },
  { id: "exact-4", split: "test", group: "exact-term", expected: [P.law], input: { profile: profile({ interests: "құқықтану" }) } },
  { id: "exact-5", split: "tune", group: "exact-term", expected: [P.se], input: { profile: profile({ interests: "Software Engineering" }) } },
  { id: "exact-6", split: "test", group: "exact-term", expected: [P.ir], input: { profile: profile({ interests: "международные отношения" }) } },

  // --- Mixed languages in one request.
  { id: "mix-1", split: "tune", group: "mixed-language", expected: IT, input: { profile: profile({ interests: "программирование и IT", goals: "software developer болғым келеді" }) } },
  { id: "mix-2", split: "test", group: "mixed-language", expected: [P.med], input: { profile: profile({ interests: "медицина, анатомия", goals: "I want to become a surgeon" }) } },
  { id: "mix-3", split: "tune", group: "mixed-language", expected: [P.econ, P.fin, P.mgmt, P.worldEcon], input: { profile: profile({ interests: "экономика", strengths: "математиканы жақсы білемін", goals: "work in a bank" }) } },
  { id: "mix-4", split: "test", group: "mixed-language", expected: [P.bio, P.biotech, P.eco, P.genetics, P.micro], input: { profile: profile({ interests: "biology and nature", goals: "работать в лаборатории" }) } },

  // --- Free-text question only.
  { id: "q-1", split: "tune", group: "question-only", expected: [P.ai, P.ds, P.cs], input: { profile: profile({}), question: "Which program teaches the most about artificial intelligence?" } },
  { id: "q-2", split: "test", group: "question-only", expected: [P.ds, P.math, P.ai], input: { profile: profile({}), question: "Где учат анализировать большие данные?" } },
  { id: "q-3", split: "tune", group: "question-only", expected: [P.intlaw, P.ir], input: { profile: profile({}), question: "Халықаралық құқықты қай жерде оқуға болады?" } },
  { id: "q-4", split: "test", group: "question-only", expected: [P.psych], input: { profile: profile({}), question: "I like listening to people and helping them with stress. What should I study?" } },

  // --- Ineligible: the matching program needs a higher score than the student has.
  { id: "inel-1", split: "tune", group: "ineligible", mustNotRecommend: P.med, input: { profile: profile({ interests: "treating patients", goals: "become a doctor", totalScore: 80 }) } },
  { id: "inel-2", split: "test", group: "ineligible", mustNotRecommend: P.med, input: { profile: profile({ interests: "лечить людей", goals: "стать врачом", totalScore: 95 }) } },
  { id: "inel-3", split: "tune", group: "ineligible", mustNotRecommend: P.math, input: { profile: profile({ interests: "mathematics, proofs, olympiad problems", totalScore: 85 }) } },
  { id: "inel-4", split: "test", group: "ineligible", mustNotRecommend: P.cs, expectedStatus: "no_eligible", input: { profile: profile({ interests: "бағдарламалау, компьютерлік ғылымдар", totalScore: 60 }) } },
  { id: "inel-5", split: "tune", group: "ineligible", mustNotRecommend: P.ai, expectedStatus: "no_eligible", input: { profile: profile({ interests: "artificial intelligence, neural networks", totalScore: 65 }) } },
  { id: "inel-6", split: "test", group: "ineligible", mustNotRecommend: P.journ, input: { profile: profile({ interests: "журналистика, новости", totalScore: 72 }) } },

  // --- Partially ineligible (added 2026-11-29 after an end-to-end test found
  // unrelated "fillers"): the best matches are closed at this score; only the
  // listed open programs are acceptable recommendations.
  { id: "partial-1", split: "tune", group: "partial-ineligible", allowedRecommendations: [], input: { profile: profile({ interests: "cybersecurity, protecting data, encryption", totalScore: 85 }) } },
  { id: "partial-2", split: "tune", group: "partial-ineligible", allowedRecommendations: [P.chemEng], input: { profile: profile({ interests: "химия, химические реакции, вещества", totalScore: 75 }) } },
  { id: "partial-3", split: "test", group: "partial-ineligible", allowedRecommendations: [P.nursing, P.pharmacy, P.biomed], input: { profile: profile({ interests: "тіс емдеу, ауыз қуысының денсаулығы", goals: "стоматолог болғым келеді", totalScore: 85 }) } },
  { id: "partial-4", split: "test", group: "partial-ineligible", allowedRecommendations: [], input: { profile: profile({ interests: "киберқауіпсіздік, деректерді қорғау, шифрлау", totalScore: 80 }) } },

  // --- Out of scope: nothing in the program data answers these.
  { id: "oos-1", split: "tune", group: "out-of-scope", expectedStatus: "no_evidence", input: { profile: profile({}), question: "What is the best recipe for plov?" } },
  { id: "oos-2", split: "test", group: "out-of-scope", expectedStatus: "no_evidence", input: { profile: profile({}), question: "Какая завтра погода в Алматы?" } },
  { id: "oos-3", split: "tune", group: "out-of-scope", expectedStatus: "no_evidence", input: { profile: profile({}), question: "Футбол матчы қашан басталады?" } },
  { id: "oos-4", split: "test", group: "out-of-scope", expectedStatus: "no_evidence", input: { profile: profile({}), question: "Who won the last Eurovision song contest?" } },

  // --- Nothing to match on.
  { id: "info-1", split: "tune", group: "needs-info", expectedStatus: "needs_more_info", input: { profile: profile({}) } },
  { id: "info-2", split: "test", group: "needs-info", expectedStatus: "needs_more_info", input: { profile: profile({ interests: "???", goals: "123" }) } },
];

export const EVAL_CASES: EvalCase[] = cases.map((c) => ({ ...c, synthetic: true }));
