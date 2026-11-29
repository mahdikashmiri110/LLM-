# LMS — Master Plan

## What this is
A site where **teachers** post projects (with requirements, links, deadline), **students** browse, pick one, and submit work for it, submissions get **scored + feedback** (by the teacher, and optionally an **AI model**), and an **admin** manages accounts and global settings (including which AI model is active).

## Roles
Exactly three, stored as `users.position` enum: `admin`, `teacher`, `student`.

- **admin** — not self-registered. Exactly one admin account is seeded on first run from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`. Admin creates and removes teacher and student accounts, and controls global AI settings. Cannot be created/removed via the UI.
- **teacher** — created by admin. Creates/publishes projects, reviews submissions, scores + gives feedback.
- **student** — created by admin. Picks a published project, submits work, can use AI help while working, sees their score/feedback afterward.

## Tech stack
- Next.js (App Router, TypeScript, Tailwind) — already scaffolded.
- Drizzle ORM + Postgres — local dev via Docker (`docker-compose.yml`, port 5433); **Neon** Postgres once deployed (swap `DATABASE_URL` only, same dialect).
- **Cloudflare R2** for file storage (submission uploads, up to 100 MB). The browser uploads straight to R2 through a presigned URL, so files never pass through the server. The bucket is private, and downloads use signed URLs.
- An AI model integration (Groq, via the Vercel AI SDK — switched from an initial OpenAI pick for cheaper/faster inference), model choice configurable by admin, default `openai/gpt-oss-20b`. `GROQ_API_KEY` is set.
- **RAG (retrieval only, not wired into the app yet).** A standalone pgvector database (`vectordb` container, port 5434) and a local Python embedding service (`embedder` container, port 8001, `intfloat/multilingual-e5-small` since the major recommender; was `bge-small-en-v1.5`). Retrieval is hybrid: vector search plus Postgres full-text search. No external AI API is called. Details are in `src/features/rag/plan.md`.

## Data model (source of truth: `src/db/schema.ts`)
- `users` — name, lastName, email, password, position (student/admin/teacher).
- `projects` — title, requirements, links, date, deadline, teacherId, publishDate, field.
- `submissions` — title, projectId, userId, file, score, date, feedback, aiFeedback, fieldOfStudy. Unique `(projectId, userId)`: one submission per student per project.
- `ai_usages` — submissionId, aiModel, usageDetail, used (boolean).
- `settings` — single global row: aiEnabled, aiModel, updatedAt (added Step 15 — admin-configurable AI toggle, DB-backed since it must be runtime-mutable from the admin UI, not an env var).

Full detail and migration workflow: see `src/db/plan.md`.

## Directory map
Every folder below has its own `plan.md` scoped to *only* that folder — read the folder's own plan before working in it, no need to read this file again once there.

| Path | Purpose |
|---|---|
| `docs/` | UI references, non-code reference material |
| `docs/ui-reference/` | Wireframes/screenshots/Figma exports to build screens from |
| `src/app/admin/` | Admin-only routes |
| `src/app/teacher/` | Teacher-only routes |
| `src/app/student/` | Student-only routes |
| `src/app/login/` | Login. Students self-register at `src/app/signup/`; teachers are admin-provisioned |
| `src/features/auth/` | Password hashing, sessions, role guards, admin bootstrap |
| `src/features/users/` | Admin's create/remove teacher & student accounts |
| `src/features/projects/` | Project CRUD business logic |
| `src/features/submissions/` | Submission create/score/feedback business logic |
| `src/features/ai/` | AI help + AI feedback + usage tracking |
| `src/lib/storage/` | Cloudflare R2 client wrapper |
| `src/db/` | Drizzle schema, migrations, DB plan (local Docker now, Neon later) |
| `src/features/rag/` | RAG pipeline: chunk, embed, store, hybrid retrieve, build prompt, plus eval. Has its own vector DB and migrations (`drizzle-rag/`). |
| `services/embedder/` | Local Python (FastAPI + sentence-transformers) embedding and rerank service used by `src/features/rag` |
| `docker/vectordb/` | Init SQL for the pgvector container |
| `src/features/majors/` | Major recommender: eligibility, hybrid matching and grounded explanation. Its tables live in the vector DB. |
| `src/app/student/majors/`, `src/app/api/majors/` | Recommender page (students) and `POST /api/majors/recommend` |
| `src/app/signup/` | Student self-registration |
| `data/` | University program data files, format docs, TODO and quality report |

## Suggested build order
1. `src/features/auth` + `src/app/login` — login, sessions, admin bootstrap from `.env`.
2. `src/features/users` + `src/app/admin` — admin can create/remove teacher & student.
3. `src/features/projects` + `src/app/teacher` — create/publish projects.
4. `src/features/submissions` + `src/app/student` — browse, pick, submit.
5. Scoring + feedback flow (teacher side) on submissions.
6. `src/features/ai` — AI help for students + AI feedback generation + usage logging, admin-configurable.
7. `src/lib/storage` — wire real Cloudflare R2 uploads in place of any dev stub. *Done: direct browser-to-R2 uploads.*
8. Deploy — swap `DATABASE_URL` to Neon, add production env vars (R2 keys, AI provider keys, `ADMIN_EMAIL`/`ADMIN_PASSWORD`, session secret). R2 also needs the bucket CORS policy in `docs/deployment.md`.
9. `src/features/rag` — connect retrieval to "Ask AI for help". Still to do: PDF/DOCX text extraction, per-user access filtering, and hosting for the vector DB and embedder. See `src/features/rag/plan.md`.

## Status
Steps 1–7 are built. Step 8 is waiting on R2 and Neon credentials. The retrieval side of step 9 is built and measured, but it isn't connected to the app. The major recommender (below) is built on branch `major-recommender`.

---

# Major recommender (branch `major-recommender`): Phase 0 plan

Status (2026-11-07): **built, phases 0–9**, one commit per phase on branch `major-recommender`. The setup, commands and limits are in `README.md`; the internals and measured results are in `src/features/majors/plan.md`.

Summary of what was measured:
- 53 real KazNU programs, 950 chunks, 0 demo records (20 on 2026-11-07, 33 more on 2026-11-29).
- On the test split, not used for tuning (53 programs, re-tuned 2026-11-29): 95% top-1 and 100% top-3, 77% of strong suggestions correct, and 100% correct handling of ineligible, off-topic and empty requests (50 synthetic cases).
- The main open item is the UNT subject combinations (`data/TODO.md`).

The rest of this section is the original Phase 0 plan, kept for the record.

## What exists today (summary)
- **RAG module** (`src/features/rag`) runs: chunk, embed, store, hybrid retrieve, build prompt. It lives in its own pgvector database (`vectordb` container, port 5434, persistent volume `lms_vectordata`, own Drizzle migrations in `drizzle-rag/`). Documents are generic (`source_type`, `source_id`), and each document records which model embedded it.
- **Embeddings** come from the local Python service (`embedder` container, port 8001), currently `BAAI/bge-small-en-v1.5` (384-d, English-only).
- **Retrieval score** = cosine + 0.5 × Postgres `ts_rank_cd`, with full-text config `english`. On the 30-question English eval this gives 93% top-1 and 100% top-3.
- **LLM:** Groq through `src/features/ai`, switched on and off by the admin (`settings` table). RAG doesn't call it yet.

## Language check (measured 2026-11-07)
Test setup: 8 English program descriptions, and 8 student questions each asked in English, Russian, Kazakh and Persian. The table shows top-1 hits out of 8.

| Model | en | ru | kk | fa |
|---|---|---|---|---|
| `bge-small-en-v1.5` (current) | 8 | 3 | 2 | 1 |
| `intfloat/multilingual-e5-small` (384-d, ~470 MB) | 7 | 7 | 7 | 7 |

The existing 30-question English eval with `multilingual-e5-small`:
- Vector only: 87% top-1 (`bge`: 80%).
- Hybrid at weight 0.5: 80% top-1, and rephrased questions only 50%. e5 similarity scores sit in a narrow band, so the keyword weight must be re-tuned for this model, on a separate tuning set.

**Recommendation: switch to `multilingual-e5-small`.**
- It has the same 384 dimensions, so no column change. Query/passage prefixes are already handled in `services/embedder/app.py`.
- Existing documents re-embed automatically on their next ingest.
- **Alternative:** `BAAI/bge-m3` (1024-d, ~2.2 GB) is stronger, but several times slower on CPU, and it needs a dimension migration.

Postgres full-text search has stemming for `english` and `russian`, but **not Kazakh or Persian**. Those languages will use the `simple` config (no stemming), so vector search carries them.

## Design decisions
1. **Program tables live in the RAG database, not the app database.**
   - Why: the eligibility filter (SQL) and the vector search must be one query joined on `program_id`, and Postgres can't join across two databases.
   - Program data is public catalogue data, so keeping it apart from user accounts is a benefit.
2. **Tables (Phase 1):**
   - `faculties`
   - `programs`: slug, names per language, degree level, languages of instruction, duration, `source_url`, `collected_at`, `is_demo`
   - `admission_requirements`: `program_id`, `year`, exam type, accepted subject combinations (jsonb), minimum score, `source`, `is_demo`
   - `courses`, `careers`, `skills`, `program_careers`, `program_skills`, `faq`
   - `program_chunks`: `program_id`, section, language, content, `embedding vector(384)`, a full-text column generated from a per-row language config, `source`, `collected_at`, `is_demo`, embedding model, content hash
   - Indexes: HNSW and GIN as today, plus B-tree indexes on the filter columns.
3. **Reuse, don't rewrite.** Keep the existing chunker, embedder and score fusion. Move the fusion maths into a small shared function so both `rag_chunks` and `program_chunks` use it. The existing `retrieve()` behaviour stays identical, and `rag:eval` checks that.
4. **Pipeline:**
   1. Validate the profile (zod).
   2. SQL eligibility gives each program a status: eligible, ineligible (with reasons) or unknown (missing data).
   3. Hybrid retrieval over chunks of the programs that pass the filter.
   4. Rank by best chunk score plus coverage (how many profile signals match).
   5. The LLM explains the top 3 using only the retrieved chunks, citing them as [n].
   6. If no chunk clears the minimum score, there is no recommendation and the answer says so.
   7. If the LLM is off or fails, return the ranked programs with quoted evidence and no generated text.
5. **Eval (Phase 7):** a new suite `rag:eval -- --suite=majors` with 40–60 cases. Each case is fixed to `tune` or `test`. Weights and thresholds are tuned on `tune` only, and the report shows `test`. The existing 30-question suite stays as a regression check.
6. **Safety:**
   - No student profile is stored.
   - Logging is opt-in, with question text, language and the returned program IDs, and nothing that identifies the student.
   - Per-IP in-memory rate limit. This only holds on one server instance; a shared limit store is noted for production.
   - zod validation and length caps on every field.

## Risks and notes
- **Real data needs web access to the university's site.** Anything I can't verify stays empty and goes into `data/TODO.md`. Demo records are flagged `is_demo = true`, and every page shows that.
- **`next@16.4.0` had critical security advisories.** Done: upgraded to 16.4.5 (commit `3ae7a8c`, `npm audit` clean).
- Switching the embedder affects the existing RAG documents too. They're re-embedded on the next ingest, and the English eval is re-run.

## Decisions (answered 2026-11-07)
1. **University:** KazNU (al-Farabi Kazakh National University) is the first data set. The code stays **university-agnostic**: the name, site and exam system come from env/config, and the programs from `data/programs/`. Another university means new data files and env values, not code changes.
2. **Languages:** English, Russian, Kazakh (`en`, `ru`, `kk`). Persian is out of scope. Full-text configs: `english`, `russian`, and `simple` for Kazakh.
3. **Scope v1:** bachelor's programs, about 15–20 to start. The schema already allows master's and doctoral programs.
4. **Exam system:** a generic model. Each requirement row has an `exam` code (e.g. `UNT`), accepted subject combinations, and a minimum total and per-subject score, by year. Kazakhstan's UNT fits this shape without special-case code.
5. **Access:** students **sign up**, then log in. This changes the original "accounts are admin-provisioned" rule: self-signup creates **student** accounts only, while teachers and the admin are still created by the admin or the seed. The recommender page and its API require a logged-in student.
6. **Approved:** embedder switch to `multilingual-e5-small`, the Next.js upgrade (done), and LLM explanations via the existing Groq integration (it respects the admin's AI toggle, with an evidence-only fallback).
