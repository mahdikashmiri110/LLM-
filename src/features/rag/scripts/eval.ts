// Usage: npm run rag:eval              vector vs hybrid, with the current RAG_EMBEDDER
//        npm run rag:eval -- --rerank  also each of those + the cross-encoder reranker
//        npm run rag:eval -- --suite=majors   the major recommender's eval (src/features/majors)
//
// Ingests the labelled benchmark in src/features/rag/eval under sourceType
// "eval" (kept apart from real documents by the filter below), then measures
// how often the right document is ranked first / in the top 3, and MRR.
import { ingestDocument, retrieve, getEmbedder, closeRagDb } from "../index";
import { EVAL_DOCS, EVAL_QUESTIONS, type EvalQuestion } from "../eval/dataset";

const SOURCE_TYPE = "eval";
const TOP_K = 5;

type Ranked = { q: EvalQuestion; rank: number | null; top: string };

async function run(hybrid: boolean, rerank: boolean): Promise<Ranked[]> {
  const results: Ranked[] = [];
  for (const q of EVAL_QUESTIONS) {
    const chunks = await retrieve(q.question, { topK: TOP_K, sourceType: SOURCE_TYPE, hybrid, rerank });
    // Rank by document, not chunk: several chunks of one doc count once.
    const docs = [...new Set(chunks.map((c) => c.document.sourceId))];
    const idx = docs.indexOf(q.answer);
    results.push({ q, rank: idx === -1 ? null : idx + 1, top: docs[0] ?? "-" });
  }
  return results;
}

function summarize(label: string, results: Ranked[]) {
  const metrics = (rs: Ranked[]) => {
    const n = rs.length;
    const hit1 = rs.filter((r) => r.rank === 1).length / n;
    const hit3 = rs.filter((r) => r.rank !== null && r.rank <= 3).length / n;
    const mrr = rs.reduce((s, r) => s + (r.rank ? 1 / r.rank : 0), 0) / n;
    return `hit@1 ${(hit1 * 100).toFixed(0).padStart(3)}%   hit@3 ${(hit3 * 100).toFixed(0).padStart(3)}%   MRR ${mrr.toFixed(2)}`;
  };

  console.log(`\n=== ${label} ===`);
  console.log(`  all        (${results.length})  ${metrics(results)}`);
  for (const kind of ["keyword", "paraphrase", "exact"] as const) {
    const subset = results.filter((r) => r.q.kind === kind);
    console.log(`  ${kind.padEnd(10)} (${subset.length})  ${metrics(subset)}`);
  }
  const misses = results.filter((r) => r.rank !== 1);
  if (misses.length) {
    console.log("  not ranked first:");
    for (const m of misses) {
      console.log(`    [${m.rank ?? "–"}] ${m.q.question}  → got ${m.top}, want ${m.q.answer}`);
    }
  }
}

async function main() {
  // `npm run rag:eval -- --suite=majors` runs the major recommender's eval instead.
  if (process.argv.includes("--suite=majors")) {
    await (await import("../../majors/scripts/eval")).runMajorsEval();
    return;
  }
  const model = await getEmbedder().identify();
  console.log(`Embedder: ${model}`);

  for (const doc of EVAL_DOCS) {
    await ingestDocument({ sourceType: SOURCE_TYPE, sourceId: doc.id, title: doc.title, text: doc.text });
  }

  const withRerank = process.argv.includes("--rerank");
  for (const hybrid of [false, true]) {
    const label = `${model} — ${hybrid ? "hybrid (vector + full-text)" : "vector only"}`;
    summarize(label, await run(hybrid, false));
    if (withRerank) summarize(`${label} + rerank`, await run(hybrid, true));
  }
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(closeRagDb);
