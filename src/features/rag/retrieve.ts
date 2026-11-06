import { and, asc, cosineDistance, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { getRagDb } from "./db";
import { ragDocuments, ragChunks } from "./db/schema";
import { getEmbedder } from "./embedder";
import { getReranker } from "./reranker";
import {
  DEFAULT_TOP_K,
  DEFAULT_MIN_SCORE,
  RERANK_CANDIDATE_MULTIPLIER,
  RERANK_MIN_CANDIDATES,
  HYBRID_CANDIDATES,
  HYBRID_KEYWORD_WEIGHT,
  FULL_TEXT_LANGUAGE,
  RAG_HYBRID,
} from "./config";

export type RetrieveOptions = {
  topK?: number;
  minScore?: number;
  // Restrict the search, e.g. to one project's material.
  sourceType?: string;
  sourceIds?: string[];
  // Override RAG_RERANK for this call (false = no cross-encoder pass).
  rerank?: boolean;
  // Override RAG_HYBRID for this call (false = vector search only).
  hybrid?: boolean;
};

export type RetrievedChunk = {
  chunkId: number;
  chunkIndex: number;
  content: string;
  score: number; // cosine similarity to the query — higher is more relevant
  keywordScore?: number; // full-text match strength 0..1, 0 = no match (hybrid only)
  fusedScore?: number; // score + HYBRID_KEYWORD_WEIGHT × keywordScore (hybrid only); order follows it unless reranked
  rerankScore?: number; // cross-encoder relevance (unbounded logit) when reranking ran; final order follows it
  document: {
    id: number;
    sourceType: string;
    sourceId: string;
    title: string;
    metadata: Record<string, unknown>;
  };
};

type Row = {
  chunkId: number;
  chunkIndex: number;
  content: string;
  distance: number;
  documentId: number;
  sourceType: string;
  sourceId: string;
  title: string;
  metadata: Record<string, unknown>;
};

/**
 * Hybrid relevance: cosine similarity plus a weighted keyword-match bonus
 * (ts_rank_cd normalized to 0..1). Shared with src/features/majors so both
 * searches score the same way.
 */
export function fuseScores(cosine: number, keywordScore: number, keywordWeight: number = HYBRID_KEYWORD_WEIGHT): number {
  return cosine + keywordWeight * keywordScore;
}

function toChunk(row: Row): RetrievedChunk {
  return {
    chunkId: row.chunkId,
    chunkIndex: row.chunkIndex,
    content: row.content,
    score: 1 - Number(row.distance),
    document: {
      id: row.documentId,
      sourceType: row.sourceType,
      sourceId: row.sourceId,
      title: row.title,
      metadata: row.metadata,
    },
  };
}

/**
 * Returns the chunks most relevant to the query, in up to three stages:
 *
 * 1. Vector search — cosine similarity, ordered by cosineDistance directly so
 *    Postgres can use the HNSW index on rag_chunks.embedding.
 * 2. Hybrid (RAG_HYBRID, default on) — a Postgres full-text search runs
 *    alongside, and every candidate from either list is scored as
 *    cosine + HYBRID_KEYWORD_WEIGHT × keyword match strength. Catches exact
 *    terms (room numbers, codes, names) that embeddings blur together.
 *    (Reciprocal rank fusion was tried first and measured worse on rephrased
 *    questions: any keyword match at all outweighed a close vector score.)
 * 3. Rerank (RAG_RERANK, default off) — a cross-encoder re-scores the
 *    candidates and picks the final topK.
 */
export async function retrieve(query: string, options: RetrieveOptions = {}): Promise<RetrievedChunk[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const topK = options.topK ?? DEFAULT_TOP_K;
  const minScore = options.minScore ?? DEFAULT_MIN_SCORE;
  const hybrid = options.hybrid ?? RAG_HYBRID;
  const reranker = options.rerank === false ? null : options.rerank ? getReranker(true) : getReranker();

  let candidateCount = topK;
  if (reranker) candidateCount = Math.max(topK * RERANK_CANDIDATE_MULTIPLIER, RERANK_MIN_CANDIDATES);
  else if (hybrid) candidateCount = Math.max(topK, HYBRID_CANDIDATES);

  const embedder = getEmbedder();
  const [embeddingModel, [queryVector]] = await Promise.all([embedder.identify(), embedder.embed([trimmed], "query")]);
  const distance = cosineDistance(ragChunks.embedding, queryVector);

  // Only compare against vectors from the same model — another model's
  // vectors live in a different space and their "similarity" is meaningless.
  const filters: SQL[] = [eq(ragDocuments.embeddingModel, embeddingModel)];
  if (options.sourceType) filters.push(eq(ragDocuments.sourceType, options.sourceType));
  if (options.sourceIds?.length) filters.push(inArray(ragDocuments.sourceId, options.sourceIds));

  // plainto_tsquery ANDs every word, so a natural-language question rarely
  // matches anything; swapping & for | makes it "any of these words".
  // A query of only stop words ("what is it?") yields an empty tsquery, which
  // matches nothing (Postgres logs a NOTICE) — vector results then stand alone.
  const tsQuery = sql`replace(plainto_tsquery(${FULL_TEXT_LANGUAGE}::regconfig, ${trimmed})::text, '&', '|')::tsquery`;
  // Normalization 32 maps the rank into 0..1 (rank / (rank + 1)), so it can be
  // added to cosine similarity on a comparable scale. One weak word match
  // scores low; several or rarer-and-denser matches score higher.
  const keywordScore = sql<number>`ts_rank_cd(${ragChunks.searchVector}, ${tsQuery}, 32)`;

  const db = getRagDb();
  const columns = {
    chunkId: ragChunks.id,
    chunkIndex: ragChunks.chunkIndex,
    content: ragChunks.content,
    distance: sql<number>`${distance}`,
    keywordScore: hybrid ? keywordScore : sql<number>`0`,
    documentId: ragDocuments.id,
    sourceType: ragDocuments.sourceType,
    sourceId: ragDocuments.sourceId,
    title: ragDocuments.title,
    metadata: ragDocuments.metadata,
  };

  const vectorQuery = db
    .select(columns)
    .from(ragChunks)
    .innerJoin(ragDocuments, eq(ragChunks.documentId, ragDocuments.id))
    .where(and(...filters))
    .orderBy(asc(distance))
    .limit(candidateCount);

  let candidates: RetrievedChunk[];

  if (!hybrid) {
    candidates = (await vectorQuery).map(toChunk);
  } else {
    // Second candidate list: chunks the vector search may have missed but that
    // contain the query's words (exact codes, room numbers, names).
    const keywordQuery = db
      .select(columns)
      .from(ragChunks)
      .innerJoin(ragDocuments, eq(ragChunks.documentId, ragDocuments.id))
      .where(and(...filters, sql`${ragChunks.searchVector} @@ ${tsQuery}`))
      .orderBy(desc(keywordScore))
      .limit(candidateCount);

    const [vectorRows, keywordRows] = await Promise.all([vectorQuery, keywordQuery]);

    // Both queries select cosine similarity *and* keyword score for every row,
    // so each candidate is scored on its actual values, not its rank — being
    // in both lists only helps as much as the keyword match is actually strong.
    const byId = new Map<number, Row & { keywordScore: number }>();
    for (const row of [...vectorRows, ...keywordRows]) byId.set(row.chunkId, row);

    candidates = [...byId.values()]
      .map((row) => {
        const chunk = toChunk(row);
        const kw = Number(row.keywordScore);
        return { ...chunk, keywordScore: kw, fusedScore: fuseScores(chunk.score, kw) };
      })
      .sort((a, b) => b.fusedScore - a.fusedScore)
      .slice(0, candidateCount);
  }

  candidates = candidates.filter((chunk) => chunk.score >= minScore);

  if (!reranker || candidates.length === 0) return candidates.slice(0, topK);

  const rerankScores = await reranker.score(
    trimmed,
    candidates.map((c) => c.content)
  );
  return candidates
    .map((c, i) => ({ ...c, rerankScore: rerankScores[i] }))
    .sort((a, b) => b.rerankScore - a.rerankScore)
    .slice(0, topK);
}
