 HEAD
# LMS with a university major recommender

A Next.js 16 + Postgres learning management system:
- **Teachers** post projects.
- **Students** submit work. Files go straight to Cloudflare R2.
- **The admin** manages accounts and AI settings.

It also includes a **major recommender**. Students describe their interests, strengths, goals and exam results, and get study programs suggested with eligibility checks and cited sources. It currently uses data for al-Farabi Kazakh National University (KazNU), but nothing in the code is specific to KazNU.

> The recommender gives **guidance, not official admission decisions**. Its program data is incomplete: see [data/TODO.md](data/TODO.md).

## How the recommender works
1. **Eligibility (SQL plus rules).** Programs are filtered by university, degree level and exam year. Each program is then marked *eligible*, *ineligible* (with the reason, such as "score 60 is below the minimum 90") or *unknown* (when the data is missing).
2. **Matching (hybrid search).** Each part of the request (interests, strengths, goals, question) is matched against program texts in English, Russian and Kazakh. Search combines meaning (vectors from a local multilingual model) with keywords (Postgres full-text search).
3. **Explanation (optional LLM).** Groq explains the top matches using *only* the retrieved text, with `[n]` citations. Any text without valid citations is discarded. If AI is off, the reasons are quoted directly from the program descriptions.

## Setup from a fresh clone
Requirements: Node 20 or newer, Docker with Compose, and about 3 GB of disk for the embedder image and model.

```bash
npm ci
cp .env.example .env            # then fill in SESSION_SECRET, ADMIN_*, and optionally R2_* / GROQ_API_KEY
docker compose up -d            # app DB (5433), vector DB (5434), embedder (8001)
                                # first start downloads the embedding model (~470 MB) — wait until
                                # `docker compose ps` shows the embedder as healthy
npm run db:migrate              # app tables
npm run db:seed                 # creates the admin account from ADMIN_EMAIL / ADMIN_PASSWORD
npm run rag:migrate             # vector DB tables (RAG + recommender)
npm run majors:validate         # check data/programs/*.json
npm run majors:ingest           # load programs + embeddings into the vector DB
npm run dev                     # http://localhost:3000
```

Then open `/signup` to create a student account, sign in, and go to **Find a Major** (`/student/majors`).

The data lives in Docker volumes (`lms_pgdata`, `lms_vectordata`, `lms_models`), so it survives container restarts. Never commit `.env`.

## Commands
| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` / `lint` | Next.js app |
| `npm run db:generate` / `db:migrate` / `db:seed` | App database (Drizzle) |
| `npm run rag:migrate` | Vector database migrations (`drizzle-rag/`) |
| `npm run majors:validate` | Validate `data/programs/*.json` |
| `npm run majors:ingest [-- <slug>] [-- --force] [-- --prune [--yes]]` | Load programs. Unchanged programs are skipped. `--prune` lists programs whose data file was removed, and `--yes` deletes them. |
| `npm run majors:report` | Regenerate `data/QUALITY_REPORT.md` |
| `npm run majors:eval [-- --tune]` | Recommender accuracy on the test split. `--tune` picks settings using the tune split only. |
| `npm run rag:eval [-- --suite=majors]` | RAG module eval, or the recommender's eval |
| `npm run majors:collect:kaznu` | One-off helper that rebuilds the KazNU data files from the official site, using a cache |

## Adding or updating a university program
See [data/README.md](data/README.md) for the file format.
1. Add or edit `data/programs/<slug>.json`. Every real fact needs a `sourceUrl` and `collectedAt`. Mark made-up data with `"isDemo": true`.
2. Run `npm run majors:validate`, then `npm run majors:ingest`. Re-running is safe: unchanged programs are skipped.
3. Run `npm run majors:report` to see which fields are still missing.

**Using another university.** Set `MAJORS_UNIVERSITY_CODE`, `_NAME` and `_URL` (plus `MAJORS_ADMISSION_EXAM` / `_YEAR`) in `.env`, then add that university's program files. If it uses a different entrance exam, add the exam and its subjects to `src/features/majors/subjects.ts`.

## Recommender settings (`.env`)
| Variable | Default | Meaning |
|---|---|---|
| `MAJORS_UNIVERSITY_CODE` / `_NAME` / `_URL` | demo values | The university the data describes |
| `MAJORS_ADMISSION_EXAM`, `MAJORS_ADMISSION_YEAR` | `UNT`, current year | The exam rules used for eligibility |
| `MAJORS_KEYWORD_WEIGHT` | 0 | Keyword bonus in hybrid search (tuned; keyword matches still add candidates) |
| `MAJORS_MIN_EVIDENCE` | 0.80 | Below this similarity, nothing is recommended (tuned) |
| `MAJORS_MAX_GAP` | 0.02 | An open program is recommended only if it scores within this of the best match overall, so closed top matches aren't replaced by unrelated ones (tuned) |
| `MAJORS_RELATIVE_MARGIN` | 0.02 | Matches further than this below the best one are labelled "weaker match" (tuned) |
| `MAJORS_RATE_LIMIT_PER_MINUTE` | 10 | API requests per student per minute |
| `MAJORS_LOG_QUESTIONS`, `MAJORS_LOG_RETENTION_DAYS` | true, 180 | Anonymous, consent-only question log |

LLM explanations use the admin's AI settings (`/admin/ai-settings`) and `GROQ_API_KEY`.

## Known limits
- **Data gaps.** UNT subject combinations, grant scores, instruction languages, courses, careers and fees are not in the data yet. Eligibility therefore checks only the paid passing score, and reports the subject check as "unknown". See [data/TODO.md](data/TODO.md). The data covers 53 of KazNU's 146 bachelor's programs.
- **Synthetic eval.** All 50 eval cases were written by the developer. Real student questions (from the consent-only log) would give a more trustworthy measure.
- **Rate limits** are kept in memory, per server instance. A multi-instance deployment needs a shared store.
- **Hosting.** The embedder (Python) and the vector database need a host that can run Docker. They can't run inside Vercel functions.
- **The existing RAG module also uses the multilingual model now.** On its 30 English questions, hybrid search scores lower than vector-only (80% vs 87% top-1) at its old keyword weight. See `src/features/rag/plan.md`.

More detail: [plan.md](plan.md) (overall plan and decisions), [src/features/majors/plan.md](src/features/majors/plan.md) (recommender internals), [docs/deployment.md](docs/deployment.md).
94b0753d (Majors Phase 9: documentation)
