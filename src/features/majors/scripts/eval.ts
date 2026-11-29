// Usage:
//   npm run majors:eval            current settings, both splits (headline = test)
//   npm run majors:eval -- --tune  grid-search settings on the TUNE split only,
//                                  then report the chosen settings once on TEST
//   (also: npm run rag:eval -- --suite=majors)
//
// Measures retrieval + ranking + eligibility. The LLM is NOT called (explain:
// false), so results don't depend on an external API and are reproducible.
import { closeRagDb } from "@/features/rag/db";
import { getEmbedder } from "@/features/rag/embedder";
import { recommend, MIN_EVIDENCE_COSINE, RELATIVE_MARGIN, MAX_GAP_FROM_BEST, type RecommendOptions, type RecommendResult } from "../recommend";
import { MAJORS_KEYWORD_WEIGHT } from "../search";
import { EVAL_CASES, type EvalCase, type CaseGroup } from "../eval/cases";

const RANKING_GROUPS: CaseGroup[] = ["paraphrase-en", "paraphrase-ru", "paraphrase-kk", "exact-term", "mixed-language", "question-only"];
const STATUS_GROUPS: CaseGroup[] = ["ineligible", "partial-ineligible", "out-of-scope", "needs-info"];

type Settings = Required<Pick<RecommendOptions, "keywordWeight" | "minEvidenceCosine" | "relativeMargin" | "maxGapFromBest">>;
type Outcome = { c: EvalCase; rank: number | null; precision: number; statusOk: boolean | null; top: string };

// Same text is embedded many times across settings — cache it for this run only.
function cacheEmbeddings() {
  const embedder = getEmbedder();
  const original = embedder.embed.bind(embedder);
  const cache = new Map<string, number[]>();
  embedder.embed = async (texts, kind) => {
    const missing = texts.filter((t) => !cache.has(`${kind}\n${t}`));
    if (missing.length) (await original(missing, kind)).forEach((v, i) => cache.set(`${kind}\n${missing[i]}`, v));
    return texts.map((t) => cache.get(`${kind}\n${t}`)!);
  };
}

function judge(c: EvalCase, r: RecommendResult): Outcome {
  const recs = r.recommendations.map((p) => p.slug);
  const top = recs[0]?.replace(/^kaznu-6b\d+-/, "") ?? `(${r.status})`;
  if (c.expected) {
    const idx = recs.findIndex((s) => c.expected!.includes(s));
    // Precision over the "strong" recommendations: are the matches we present as
    // strong actually right? (Weaker alternatives are labelled as such in the UI.)
    const strong = r.recommendations.filter((p) => p.strength === "strong").map((p) => p.slug);
    const precision = strong.length ? strong.filter((s) => c.expected!.includes(s)).length / strong.length : 0;
    return { c, rank: idx === -1 ? null : idx + 1, precision, statusOk: null, top };
  }
  if (c.allowedRecommendations) {
    const allowed = c.allowedRecommendations;
    const ok = recs.every((s) => allowed.includes(s)) && (allowed.length === 0 ? r.status === "no_eligible" : recs.length > 0);
    return { c, rank: null, precision: 0, statusOk: ok, top };
  }
  let ok = c.expectedStatus ? r.status === c.expectedStatus : true;
  if (c.mustNotRecommend) ok = ok && !recs.includes(c.mustNotRecommend);
  return { c, rank: null, precision: 0, statusOk: ok, top };
}

async function run(cases: EvalCase[], s: Settings): Promise<Outcome[]> {
  const out: Outcome[] = [];
  for (const c of cases) out.push(judge(c, await recommend(c.input, { ...s, explain: false })));
  return out;
}

function metrics(outcomes: Outcome[]) {
  const ranking = outcomes.filter((o) => o.c.expected);
  const status = outcomes.filter((o) => o.statusOk !== null);
  const n = ranking.length || 1;
  return {
    nRank: ranking.length,
    hit1: ranking.filter((o) => o.rank === 1).length / n,
    hit3: ranking.filter((o) => o.rank !== null).length / n,
    mrr: ranking.reduce((s, o) => s + (o.rank ? 1 / o.rank : 0), 0) / n,
    precision: ranking.reduce((s, o) => s + o.precision, 0) / n,
    nStatus: status.length,
    statusAcc: status.filter((o) => o.statusOk).length / (status.length || 1),
  };
}

// One number to compare settings on the tune split: ranking quality plus
// correct handling of ineligible / out-of-scope / empty requests.
const objective = (m: ReturnType<typeof metrics>) => m.hit1 + 0.5 * m.precision + m.statusAcc;
// (Defined before tuning; precision = share of "strong" recommendations that are expected.)

const pct = (x: number) => `${(x * 100).toFixed(0).padStart(3)}%`;

function report(title: string, outcomes: Outcome[]) {
  console.log(`\n=== ${title} ===`);
  const all = metrics(outcomes);
  console.log(`  ranking cases (${all.nRank}): hit@1 ${pct(all.hit1)}  hit@3 ${pct(all.hit3)}  MRR ${all.mrr.toFixed(2)}  strong-precision ${pct(all.precision)}`);
  console.log(`  status cases  (${all.nStatus}): correct ${pct(all.statusAcc)}`);
  for (const g of RANKING_GROUPS) {
    const m = metrics(outcomes.filter((o) => o.c.group === g));
    if (m.nRank) console.log(`    ${g.padEnd(15)} (${m.nRank})  hit@1 ${pct(m.hit1)}  hit@3 ${pct(m.hit3)}  MRR ${m.mrr.toFixed(2)}`);
  }
  for (const g of STATUS_GROUPS) {
    const m = metrics(outcomes.filter((o) => o.c.group === g));
    if (m.nStatus) console.log(`    ${g.padEnd(15)} (${m.nStatus})  correct ${pct(m.statusAcc)}`);
  }
  const misses = outcomes.filter((o) => (o.c.expected && o.rank !== 1) || o.statusOk === false);
  if (misses.length) {
    console.log("  not ranked first / wrong status:");
    for (const o of misses) console.log(`    [${o.rank ?? "–"}] ${o.c.id.padEnd(8)} got ${o.top}${o.c.expected ? `, want ${o.c.expected[0].replace(/^kaznu-6b\d+-/, "")}` : `, want ${o.c.expectedStatus ?? `not ${o.c.mustNotRecommend}`}`}`);
  }
  return all;
}

const fmt = (s: Settings) =>
  `keywordWeight=${s.keywordWeight} minEvidence=${s.minEvidenceCosine} relativeMargin=${s.relativeMargin} maxGap=${s.maxGapFromBest}`;

export async function runMajorsEval() {
  cacheEmbeddings();
  const tune = EVAL_CASES.filter((c) => c.split === "tune");
  const test = EVAL_CASES.filter((c) => c.split === "test");
  console.log(`Embedder: ${await getEmbedder().identify()}`);
  console.log(`Cases: ${EVAL_CASES.length} (all synthetic) — tune ${tune.length}, test ${test.length}. LLM not called.`);

  const current: Settings = { keywordWeight: MAJORS_KEYWORD_WEIGHT, minEvidenceCosine: MIN_EVIDENCE_COSINE, relativeMargin: RELATIVE_MARGIN, maxGapFromBest: MAX_GAP_FROM_BEST };

  if (!process.argv.includes("--tune") && !process.argv.includes("--tune-gap")) {
    report(`TUNE split, current settings (${fmt(current)})`, await run(tune, current));
    report(`TEST split, current settings — headline`, await run(test, current));
    return;
  }

  // Grid search on TUNE only. Current settings first, so ties keep them.
  // --tune-gap: only the max-gap rule, holding the other settings fixed.
  const grid: Settings[] = [current];
  if (process.argv.includes("--tune-gap")) {
    for (const maxGapFromBest of [Infinity, 0.06, 0.05, 0.04, 0.03, 0.02]) grid.push({ ...current, maxGapFromBest });
  } else {
    for (const keywordWeight of [0, 0.1, 0.25, 0.5])
      for (const minEvidenceCosine of [0.78, 0.8, 0.82])
        for (const relativeMargin of [Infinity, 0.06, 0.04, 0.02])
          grid.push({ keywordWeight, minEvidenceCosine, relativeMargin, maxGapFromBest: current.maxGapFromBest });
  }

  let best = { s: current, score: -Infinity, m: metrics([]) };
  console.log(`\nGrid search on TUNE (${grid.length} settings):`);
  for (const s of grid) {
    const m = metrics(await run(tune, s));
    const score = objective(m);
    if (score > best.score + 1e-9) best = { s, score, m };
    console.log(`  ${fmt(s).padEnd(62)} hit@1 ${pct(m.hit1)} prec ${pct(m.precision)} status ${pct(m.statusAcc)}  → ${score.toFixed(3)}`);
  }
  console.log(`\nChosen on TUNE: ${fmt(best.s)} (objective ${best.score.toFixed(3)})`);

  report(`TUNE split, chosen settings`, await run(tune, best.s));
  report(`TEST split, chosen settings — headline (not used for choosing)`, await run(test, best.s));
  report(`TEST split, previous settings, for comparison (${fmt(current)})`, await run(test, current));
}

// Run directly (npm run majors:eval); when imported by rag:eval, that script calls runMajorsEval itself.
if (/majors[\\/]scripts[\\/]eval\.ts$/.test(process.argv[1] ?? "")) {
  runMajorsEval()
    .catch((e) => {
      console.error(e instanceof Error ? e.stack : e);
      process.exitCode = 1;
    })
    .finally(closeRagDb);
}
