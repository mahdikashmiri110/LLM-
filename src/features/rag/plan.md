# src/features/rag/ — Plan

## Scope
Retrieval-Augmented Generation **plumbing only**: chunk → embed → store → retrieve → build prompt. Runs fully locally. **No external AI API is called anywhere in this module.** Embeddings come from a local Python model in Docker. The module is **not wired into the app** yet (no pages/actions import it).

## Infrastructure
- Standalone pgvector container: `vectordb` in `docker-compose.yml` (port **5434**, user/pass/db `rag`, volume `lms_vectordata`, its own `rag` network). Separate from the app DB (`db`, port 5433) — no shared tables, no foreign keys across them.
- `docker/vectordb/init.sql` enables the `vector` extension on first start of an empty volume.
- Own Drizzle config `drizzle.rag.config.ts` → migrations in `drizzle-rag/`. Env var: `VECTOR_DATABASE_URL`.
- Local Python embedding service: `embedder` in `docker-compose.yml` (`services/embedder`, port **8001**, `rag` network). FastAPI + sentence-transformers on CPU, endpoints `/health`, `/embed`, `/rerank`. Models download once into the `lms_models` volume (~220 MB), then run offline. Image is ~2 GB (CPU-only torch).

## Configuration (env)
| Var | Default | Meaning |
|---|---|---|
| `RAG_EMBEDDER` | `hashing` (`.env` sets `python`) | `python` → local service; anything else → `HashingEmbedder` |
| `RAG_HYBRID` | `true` | Add Postgres full-text search to vector search (see results) |
| `RAG_KEYWORD_WEIGHT` | `0.5` | How much keyword match strength adds to cosine similarity in hybrid scoring |
| `RAG_RERANK` | `false` | Re-score top candidates with the cross-encoder (see results — currently hurts) |
| `EMBEDDER_URL` | `http://localhost:8001` | Where the Python service listens |

Models are chosen in `docker-compose.yml` (`EMBED_MODEL`, `RERANK_MODEL`). Defaults: `intfloat/multilingual-e5-small` (384-d, matches the `vector(384)` column; switched from `BAAI/bge-small-en-v1.5` on 2026-11-07 for Russian and Kazakh, see the root `plan.md`) and `cross-encoder/ms-marco-MiniLM-L-6-v2`. `services/embedder/app.py` applies each model's query/passage prefix automatically.

## Files
| File | Role |
|---|---|
| `config.ts` | Dimensions, chunk size/overlap, topK, rerank candidate count, context budget, env switches |
| `db/schema.ts` | `rag_documents` (one per source, unique `(source_type, source_id)`, content hash, **embedding_model**) and `rag_chunks` (`vector(384)` + HNSW cosine index, generated `search_vector` tsvector + GIN index) |
| `db/index.ts` | Lazy client on `VECTOR_DATABASE_URL` (`getRagDb`, `closeRagDb`) |
| `chunker.ts` | Recursive splitter (paragraph → line → sentence → word → chars) with overlap |
| `embedder.ts` | `Embedder` interface, `PythonEmbedder` (HTTP to the local service), `HashingEmbedder` fallback; `getEmbedder()` picks via `RAG_EMBEDDER` |
| `reranker.ts` | `Reranker` interface, `PythonReranker`; `getReranker()` returns null unless `RAG_RERANK=true` |
| `ingest.ts` | `ingestDocument` (no-op if same text **and** same model; otherwise atomic chunk replace), `deleteDocument` |
| `retrieve.ts` | `retrieve(query, { topK, minScore, sourceType, sourceIds, hybrid, rerank })` — cosine search restricted to the current model's vectors, plus full-text (hybrid), optional rerank |
| `context.ts` | `buildContext` (numbered sources within a char budget), `buildRagPrompt` (returns the prompt string; does not send it) |
| `eval/dataset.ts` | 10 course docs + 30 labelled questions (12 keyword, 12 paraphrase, 6 exact-term) |
| `scripts/ingest.ts`, `scripts/query.ts`, `scripts/eval.ts` | CLI for local testing and measuring accuracy |

## Local workflow
```
docker compose up -d vectordb embedder
npm run rag:migrate
npm run rag:ingest -- ./notes.md course-material week-1 "Week 1 notes"
npm run rag:query -- "what is due in week 1?"
npm run rag:eval                      # accuracy: vector vs hybrid
npm run rag:eval -- --rerank          # … and each with the reranker
```
Switching embedder (or model) needs no manual step: retrieval only compares vectors from the active model, and the next ingest of each document re-embeds it. Documents never re-ingested simply won't be found until they are.

## Measured accuracy (`npm run rag:eval`)
hit@1 = right document ranked first; hit@3 = in the top 3; MRR = average of 1/rank.

**Current set: 30 questions** (12 keyword, 12 paraphrase, 6 exact-term), embedder `bge-small-en-v1.5`:

| Setup | hit@1 | hit@3 | MRR | paraphrase hit@1 | exact hit@1 |
|---|---|---|---|---|---|
| Vector only | 80% | 100% | 0.89 | 83% | 33% |
| Vector + `ms-marco-MiniLM` rerank | 87% | 97% | 0.92 | 67% | 100% |
| **Hybrid, score fusion, weight 0.5 (default)** | **93%** | **100%** | **0.97** | **83%** | **100%** |
| Hybrid + `ms-marco-MiniLM` rerank | 87% | 97% | 0.92 | 67% | 100% |

Earlier runs on the first 24 questions (before the exact-term questions were added):

| Setup | hit@1 | hit@3 | MRR | paraphrase hit@1 |
|---|---|---|---|---|
| `hashing-v1` placeholder | 42% | 54% | 0.52 | 8% |
| `bge-small-en-v1.5`, vector only | 92% | 100% | 0.96 | 83% |
| + `ms-marco-MiniLM` rerank | 83% | 96% | 0.90 | 67% |
| + `BAAI/bge-reranker-base` rerank (1.1 GB) | 96% | 96% | 0.96 | 92% |

Findings:
- **Hybrid fixes exact-term questions without hurting rephrased ones**, but only with *score* fusion (cosine + 0.5 × `ts_rank_cd`). Reciprocal rank fusion was tried first and dropped rephrased questions to 58–67% at every weight, because any keyword match at all outweighed a close vector score. Weights of 0.25 and 0.5 tie at the best result; from 1 upward, rephrased accuracy drops (75%, then 58%).
- **Reranking stays off.** `ms-marco-MiniLM` (trained on web search queries) hurts rephrased questions. `bge-reranker-base` was a wash: better top-1 but it dropped one answer out of the top 5, the same MRR as no reranker, plus a 1.1 GB model and slower queries. It is cached in the `lms_models` volume; set `RERANK_MODEL: BAAI/bge-reranker-base` in docker-compose.yml to try it on real data.
- The set is small (one question is about 3 points) and the weight was tuned on it. Treat it as a sanity check, and re-run on real course material before tuning further.

### After switching to `multilingual-e5-small` (2026-11-07)
Same 30 questions:

| Setup | hit@1 | hit@3 | MRR | paraphrase hit@1 | exact hit@1 |
|---|---|---|---|---|---|
| Vector only | 87% | 100% | 0.93 | 75% | 83% |
| Hybrid, weight 0.5 | 80% | 100% | 0.89 | 50% | 100% |

With this model, hybrid search at weight 0.5 is **worse** than vector-only. e5 similarities sit in a narrow band, so the keyword bonus dominates. The major recommender uses weight 0.1, tuned on its own tune split. For this module, don't re-tune on these 30 questions, since they're its only test set. Either add a separate tuning set first, or set `RAG_HYBRID=false` / `RAG_KEYWORD_WEIGHT` based on a new set.

## Ideas to raise accuracy further
1. **Real evaluation data:** collect actual student questions and the document that answers each one. That will say more than any of the tweaks below.
2. **Larger embedder:** `BAAI/bge-base-en-v1.5` (768-d, about 440 MB). It needs `EMBEDDING_DIMENSIONS = 768`, then `rag:generate` + `rag:migrate`, then a re-ingest. For non-English material use `intfloat/multilingual-e5-small` (384-d, prefixes already handled). If you switch language, also change `FULL_TEXT_LANGUAGE`.
3. **Reranker on real data:** see above.

## Known limitations
- **Plain text only.** No PDF/DOCX extraction yet — callers pass text.
- **No generation.** `buildRagPrompt` output is meant to go to `generateText` in `src/features/ai` once connected.
- **Deployment.** The Python service runs locally. In production it would need its own host (any Docker host). It can't run inside Vercel functions.

## Next steps when connecting
1. Pick what gets ingested (project requirements, teacher reference uploads, extracted submission text) and call `ingestDocument` when it's created/updated, `deleteDocument` when removed.
2. In `src/features/ai/help.ts`, `retrieve(prompt, { sourceType: "project", sourceIds: [projectId] })` → `buildRagPrompt` → `generateText`.

## Depends on
The `vectordb` and `embedder` containers only. Nothing in `src/db` or any external service.
