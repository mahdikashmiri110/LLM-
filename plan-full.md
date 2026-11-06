# LMS — Full Build Task List

Sequential, one-by-one build order for the whole project. Each step names exactly what gets built, which prior steps it depends on, and which new packages/env vars/external services it needs. Build in order — later steps assume earlier ones exist.

Not started yet. This file is the plan only.

---

## Already done (baseline — not steps, just current state)
- Next.js app scaffolded: TypeScript, Tailwind, ESLint, App Router, `src/` dir.
- Local Postgres running via Docker (`docker-compose.yml`, container `lms-db-1`, host port **5433**).
- Drizzle ORM schema (`src/db/schema.ts`) for `users`, `projects`, `submissions`, `ai_usages`, migration generated + applied.
- Full directory structure + a scoped `plan.md` in every folder (`src/app/(admin|teacher|student|auth)`, `src/features/{auth,users,projects,submissions,ai}`, `src/lib/storage`, `src/db`, `docs`).
- `.env` / `.env.example` with `DATABASE_URL`.

---

## Step 1 — Env & secrets scaffolding
**Builds:** Add placeholder keys to `.env` and `.env.example`: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET`.
**Depends on:** nothing.
**New packages:** none.

## Step 2 — Auth core (`src/features/auth`)
**Builds:** password hash/verify helper, session issue/verify helper (signed cookie), `requireRole(position)` guard helper usable by server code/middleware.
**Depends on:** Step 1 (`SESSION_SECRET`), existing `users` table.
**New packages:** `bcryptjs` (hashing), `jose` (signing/verifying the session cookie).

## Step 3 — Admin bootstrap
**Builds:** bootstrap routine that checks for a `users` row with `position = 'admin'` and creates one from `ADMIN_EMAIL`/`ADMIN_PASSWORD` if missing. Decide once: lives in `src/db/seed.ts` run manually, or an on-boot check inside `src/features/auth` — not both.
**Depends on:** Step 1 (env vars), Step 2 (password hashing).
**New packages:** none.

## Step 4 — Login/logout UI (`src/app/login`)
**Builds:** login page + form, logout action, post-login redirect to `/admin`, `/teacher`, or `/student` based on `position`.
**Depends on:** Step 2 (session), Step 3 (an admin must exist to log in as).
**New packages:** none (`zod` optional here for form validation — see Step 20).

## Step 5 — Role-guard middleware / route protection
**Builds:** `proxy.ts` (or per-folder layout checks) enforcing that `/admin` only admits `position === 'admin'`, `/teacher` only `'teacher'`, `/student` only `'student'`; redirects unauthenticated requests to `/login`.
**Depends on:** Step 2 (session reader), Step 4 (somewhere to redirect to).
**New packages:** none.

## Step 6 — User management backend (`src/features/users`)
**Builds:** create teacher/student account, list teachers, list students, remove account (admin-only business logic — no route handlers here, just the functions).
**Depends on:** Step 2 (hashing).
**New packages:** none.

## Step 7 — Admin UI: dashboard + user management (`src/app/admin`)
**Builds:** admin dashboard (counts), teacher list/create/remove screen, student list/create/remove screen.
**Depends on:** Step 5 (route is guarded), Step 6 (backend to call).
**New packages:** none.

## Step 8 — Project backend (`src/features/projects`)
**Builds:** create/update/delete project, publish (set `publishDate`), list-all (admin), list-own (teacher), list-published (student), validation (title/requirements required, deadline must be future).
**Depends on:** Step 2 (need current user/role to scope ownership checks).
**New packages:** `zod` (input validation) — install now, reused by later steps too.

## Step 9 — Teacher UI: project management (`src/app/teacher`)
**Builds:** create/edit project form, publish action, "my projects" list with submission counts.
**Depends on:** Step 5 (guarded route), Step 8 (backend).
**New packages:** none.

## Step 10 — Student UI: browse projects (`src/app/student`, part 1)
**Builds:** published-projects list (filter by `field`, sort by `deadline`), project detail page.
**Depends on:** Step 5, Step 8.
**New packages:** none.

## Step 11 — File storage client (`src/lib/storage`)
**Builds:** Cloudflare R2 wrapper — upload, get signed/download URL, delete.
**Depends on:** nothing in-app, but requires the external Cloudflare R2 bucket to already exist.
**New packages:** `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner` (R2 is S3-compatible).
**New env vars:** `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`. (`R2_PUBLIC_URL` was dropped later — the bucket is private and downloads use signed URLs.)

## Step 12 — Submission backend (`src/features/submissions`)
**Builds:** create submission (stores file reference from Step 11), list by project (teacher), list own (student), list-all (admin), set `score`/`feedback`.
**Depends on:** Step 8 (a project to submit against), Step 11 (file handling).
**New packages:** none (reuses `zod` from Step 8).

## Step 13 — Student UI: submit work (`src/app/student`, part 2)
**Builds:** submission form (title, fieldOfStudy, file upload), "my results" view showing score/feedback once reviewed.
**Depends on:** Step 10 (browsing leads here), Step 12 (backend).
**New packages:** none.

## Step 14 — Teacher UI: review & score (`src/app/teacher`, part 2)
**Builds:** per-project submissions list, submission detail view (file link via storage), score + feedback form.
**Depends on:** Step 9, Step 12.
**New packages:** none.

## Step 15 — AI settings (`src/features/ai`, part 1)
**Builds:** decide storage for "active AI model" + "AI features enabled" (new minimal `settings` table via Drizzle migration, or a simpler config row — pick one), get/set functions.
**Depends on:** Step 2 (admin-only write access).
**New packages:** none.
**Possible DB change:** if a `settings` table is chosen, run `npm run db:generate` + `npm run db:migrate` here.

## Step 16 — Admin UI: AI settings (`src/app/admin`, part 2)
**Builds:** toggle/select screen for active model + enabled flag.
**Depends on:** Step 7 (admin shell exists), Step 15 (backend).
**New packages:** none.

## Step 17 — AI provider integration + usage logging (`src/features/ai`, part 2)
**Builds:** pick an AI provider/SDK, implement the "ask AI for help" call, log every call to `ai_usages` (`submissionId`, `aiModel`, `usageDetail`, `used`).
**Depends on:** Step 15 (must respect the enabled toggle + chosen model), Step 12 (needs a submission to attach usage to).
**New packages:** `ai` (Vercel AI SDK) + `@ai-sdk/groq` — Groq chosen as the provider (switched from an initial OpenAI pick — cheaper/faster inference), default model `openai/gpt-oss-20b`.
**New env vars:** `GROQ_API_KEY`.

## Step 18 — Student UI: AI help (`src/app/student`, part 3)
**Builds:** AI help/chat widget on the submission-in-progress screen, only rendered if admin has AI enabled (Step 15).
**Depends on:** Step 13, Step 17.
**New packages:** none.

## Step 19 — AI feedback generation
**Builds:** after a submission is made (or on teacher request), call the AI model to produce feedback text, store it in `submissions.aiFeedback`.
**Depends on:** Step 12 (`submissions` row to update), Step 17 (AI call plumbing).
**New packages:** none.

## Step 20 — Surface AI feedback + usage in existing UIs
**Builds:** show `aiFeedback` in the teacher's review screen (Step 14) and the student's results view (Step 13); show `ai_usages` in admin oversight (Step 21).
**Depends on:** Step 14, Step 19.
**New packages:** none.

## Step 21 — Admin oversight views
**Builds:** read-only "all projects" and "all submissions" lists in `src/app/admin`.
**Depends on:** Step 7, Step 8, Step 12.
**New packages:** none.

## Step 22 — Validation & error-state pass
**Builds:** apply `zod` schemas consistently to every form/server action introduced in Steps 4–21; add loading/error/empty states across those same screens.
**Depends on:** Steps 4 through 21 (everything there is to validate).
**New packages:** none (`zod` already installed in Step 8).

## Step 23 — UI reference population (ongoing, non-blocking)
**Builds:** drop real wireframes/screenshots into `docs/ui-reference/` as each screen in Steps 4–21 is actually designed/built.
**Depends on:** whichever UI step it documents.
**New packages:** none.

## Step 24 — Deployment prep
**Builds:** point `DATABASE_URL` at a Neon Postgres connection string, re-run migrations against it, assemble the full production env var list (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `R2_*`, AI provider key, `DATABASE_URL`).
**Depends on:** Steps 1–22 functionally complete; requires a Neon project already created (external).
**New packages:** none.

## Step 25 — Deploy
**Builds:** deploy the Next.js app to Vercel (decided — see `docs/deployment.md`), set the Step 24 env vars on the host, confirm the admin bootstrap (Step 3) runs once against the Neon DB, smoke-test all three roles end to end.
**Depends on:** Step 24.
**New packages:** none.

---

## Dependency graph (quick view)
```
1 → 2 → 3 → 4 → 5 ─┬→ 6 → 7 ──────────────────────────────┐
                    ├→ 8 → 9                                │
                    │     └→ 10 → 13 ← 11                   │
                    │           10 → 13                      │
                    │     8 → 12 ← 11                        │
                    │     9,12 → 14                          ├→ 21 → 22 → 24 → 25
                    └→ 15 → 16 (needs 7) ─┐                  │
                          15 → 17 → 18 (needs 13)            │
                          17,12 → 19 → 20 (needs 14) ────────┘
                                   23 documents 4–21 as they land
```
