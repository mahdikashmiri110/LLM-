import { and, asc, cosineDistance, desc, eq, inArray, notInArray, sql } from "drizzle-orm";
import { getRagDb } from "@/features/rag/db";
import { getEmbedder } from "@/features/rag/embedder";
import { fuseScores } from "@/features/rag/retrieve";
import { programChunks } from "./db/schema";
import { FULL_TEXT_CONFIG, type Language } from "./config";
import { detectLanguage } from "./language";

// Tuned with `npm run majors:eval -- --tune` on the *tune* split only (see eval/).
// History: 0.1 with 20 programs (2026-11-07); 0 with 53 programs (2026-11-29).
// multilingual-e5 similarities sit in a narrow band, so any keyword bonus starts
// to override meaning as the catalogue grows. At 0 the keyword list still adds
// candidates (exact codes, names), it just doesn't change their score.
export const MAJORS_KEYWORD_WEIGHT = Number(process.env.MAJORS_KEYWORD_WEIGHT ?? 0);
const CANDIDATES_PER_LIST = 80; // per query, from each of the vector and keyword lists

export type ChunkHit = {
  chunkId: number;
  programId: number;
  section: string;
  language: string;
  content: string;
  sourceUrl: string | null;
  collectedAt: string | null;
  isDemo: boolean;
  cosine: number;
  keyword: number;
  score: number; // fused
};

/**
 * Hybrid search over program_chunks for one query, restricted to the given
 * programs. Same scoring as the RAG module (cosine + weight × ts_rank_cd);
 * the keyword part uses the query's own language config, so a Russian query
 * is stemmed like the Russian chunks it should match.
 */
export async function searchChunks(
  queryVector: number[],
  queryText: string,
  programIds: number[],
  opts: {
    embeddingModel: string;
    keywordWeight?: number;
    language?: Language | null;
    limit?: number;
    // e.g. ["requirements"]: generated admission text is near-identical across
    // programs, so it says nothing about *topic* and only adds noise when
    // matching interests (it is still searched for explicit questions).
    excludeSections?: string[];
  }
): Promise<ChunkHit[]> {
  if (programIds.length === 0) return [];
  const db = getRagDb();
  const limit = opts.limit ?? CANDIDATES_PER_LIST;
  const lang = opts.language ?? detectLanguage(queryText) ?? "en";
  const distance = cosineDistance(programChunks.embedding, queryVector);
  const tsQuery = sql`replace(plainto_tsquery(${FULL_TEXT_CONFIG[lang]}::regconfig, ${queryText})::text, '&', '|')::tsquery`;
  const keyword = sql<number>`ts_rank_cd(${programChunks.searchVector}, ${tsQuery}, 32)`;

  const columns = {
    chunkId: programChunks.id,
    programId: programChunks.programId,
    section: programChunks.section,
    language: programChunks.language,
    content: programChunks.content,
    sourceUrl: programChunks.sourceUrl,
    collectedAt: programChunks.collectedAt,
    isDemo: programChunks.isDemo,
    distance: sql<number>`${distance}`,
    keyword,
  };
  const scope = and(
    inArray(programChunks.programId, programIds),
    eq(programChunks.embeddingModel, opts.embeddingModel),
    opts.excludeSections?.length ? notInArray(programChunks.section, opts.excludeSections) : undefined
  );

  const [vectorRows, keywordRows] = await Promise.all([
    db.select(columns).from(programChunks).where(scope).orderBy(asc(distance)).limit(limit),
    db
      .select(columns)
      .from(programChunks)
      .where(and(scope, sql`${programChunks.searchVector} @@ ${tsQuery}`))
      .orderBy(desc(keyword))
      .limit(limit),
  ]);

  const byId = new Map<number, ChunkHit>();
  for (const r of [...vectorRows, ...keywordRows]) {
    const cosine = 1 - Number(r.distance);
    const kw = Number(r.keyword);
    byId.set(r.chunkId, {
      chunkId: r.chunkId,
      programId: r.programId,
      section: r.section,
      language: r.language,
      content: r.content,
      sourceUrl: r.sourceUrl,
      collectedAt: r.collectedAt,
      isDemo: r.isDemo,
      cosine,
      keyword: kw,
      score: fuseScores(cosine, kw, opts.keywordWeight ?? MAJORS_KEYWORD_WEIGHT),
    });
  }
  return [...byId.values()].sort((a, b) => b.score - a.score);
}

/** Embeds several query texts in one call (the embedder applies the query prefix). */
export async function embedQueries(texts: string[]): Promise<{ vectors: number[][]; model: string }> {
  const embedder = getEmbedder();
  const [model, vectors] = await Promise.all([embedder.identify(), texts.length ? embedder.embed(texts, "query") : []]);
  return { vectors, model };
}
