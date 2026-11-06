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
- **Cloudflare R2** for file storage (submission uploads) — not Neon, not local disk, once implemented.
- An AI model integration (Groq, via the Vercel AI SDK — switched from an initial OpenAI pick for cheaper/faster inference), model choice configurable by admin, default `openai/gpt-oss-20b`. `GROQ_API_KEY` is set.

## Data model (source of truth: `src/db/schema.ts`)
- `users` — name, lastName, email, password, position (student/admin/teacher).
- `projects` — title, requirements, links, date, deadline, teacherId, publishDate, field.
- `submissions` — title, projectId, userId, file, score, date, feedback, aiFeedback, fieldOfStudy.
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
| `src/app/login/` | Login (no sign-up — accounts are admin-provisioned) |
| `src/features/auth/` | Password hashing, sessions, role guards, admin bootstrap |
| `src/features/users/` | Admin's create/remove teacher & student accounts |
| `src/features/projects/` | Project CRUD business logic |
| `src/features/submissions/` | Submission create/score/feedback business logic |
| `src/features/ai/` | AI help + AI feedback + usage tracking |
| `src/lib/storage/` | Cloudflare R2 client wrapper |
| `src/db/` | Drizzle schema, migrations, DB plan (local Docker now, Neon later) |

## Suggested build order
1. `src/features/auth` + `src/app/login` — login, sessions, admin bootstrap from `.env`.
2. `src/features/users` + `src/app/admin` — admin can create/remove teacher & student.
3. `src/features/projects` + `src/app/teacher` — create/publish projects.
4. `src/features/submissions` + `src/app/student` — browse, pick, submit.
5. Scoring + feedback flow (teacher side) on submissions.
6. `src/features/ai` — AI help for students + AI feedback generation + usage logging, admin-configurable.
7. `src/lib/storage` — wire real Cloudflare R2 uploads in place of any dev stub.
8. Deploy — swap `DATABASE_URL` to Neon, add production env vars (R2 keys, AI provider keys, `ADMIN_EMAIL`/`ADMIN_PASSWORD`, session secret).

## Scope of this pass
This pass only creates the directories and each folder's `plan.md`. No feature code yet.
