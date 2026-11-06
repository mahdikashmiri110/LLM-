// Single source of truth for RAG tuning knobs. Changing EMBEDDING_DIMENSIONS
// changes the `vector(n)` column type, so it needs a new migration
// (npm run rag:generate && npm run rag:migrate) and a re-ingest of everything.
// 384 matches the default Python model (BAAI/bge-small-en-v1.5).
export const EMBEDDING_DIMENSIONS = 384;

export const CHUNK_SIZE = 1000; // characters per chunk (upper bound)
export const CHUNK_OVERLAP = 200; // characters shared between neighbouring chunks

export const DEFAULT_TOP_K = 5;
export const DEFAULT_MIN_SCORE = 0; // cosine similarity, -1..1 (normalized vectors: 0..1 in practice)

// When reranking, vector search first fetches this many candidates per
// requested result, then the reranker picks the best topK of them.
export const RERANK_CANDIDATE_MULTIPLIER = 4;
export const RERANK_MIN_CANDIDATES = 20;

// Hybrid search: vector + Postgres full-text candidates, each scored as
// cosine + HYBRID_KEYWORD_WEIGHT × keyword match strength (0..1).
export const HYBRID_CANDIDATES = 20; // fetched from each list before fusing
// Tuned with `npm run rag:eval`; override per run with RAG_KEYWORD_WEIGHT.
export const HYBRID_KEYWORD_WEIGHT = Number(process.env.RAG_KEYWORD_WEIGHT ?? 0.5);
// Postgres text-search config for stemming/stop words. Changing it changes the
// generated column, so it needs rag:generate + rag:migrate.
export const FULL_TEXT_LANGUAGE = "english";

export const MAX_CONTEXT_CHARS = 6000; // budget for retrieved text in a built prompt

// "python" → local sentence-transformers service; anything else → HashingEmbedder.
export const RAG_EMBEDDER = process.env.RAG_EMBEDDER ?? "hashing";
export const RAG_RERANK = process.env.RAG_RERANK === "true";
export const RAG_HYBRID = process.env.RAG_HYBRID !== "false";
export const EMBEDDER_URL = process.env.EMBEDDER_URL ?? "http://localhost:8001";
export const EMBEDDER_TIMEOUT_MS = 60_000;
