# src/db/ — Plan

## Scope
Data layer only — already partially implemented. This is the base layer everything else in `src/features/*` and `src/app/*` depends on.

## Current state
- `schema.ts` — Drizzle ORM schema, single source of truth for all entities:
  - `users` — name, lastName, email (unique), password, position (enum: `student`/`admin`/`teacher`).
  - `projects` — title, requirements, links, date, deadline, teacherId (→ users), publishDate, field.
  - `submissions` — title, projectId (→ projects), userId (→ users), file, score, date, feedback, aiFeedback, fieldOfStudy. Unique index `(project_id, user_id)` (migration 0002) backs the one-submission-per-project rule, so concurrent submits can't both succeed.
  - `ai_usages` — submissionId (→ submissions), aiModel, usageDetail, used (boolean).
  - `settings` — single global row: aiEnabled, aiModel, updatedAt. Added in a second migration (Step 15) once `src/features/ai` needed somewhere to persist the admin's AI toggle.
  - Drizzle `relations()` are defined for the four entity tables for typed joins (`settings` is a flat singleton, no relations needed).
- `index.ts` — the `db` client, built from `DATABASE_URL`.
- Local dev DB: Postgres 16 via `docker-compose.yml` at repo root, container `lms-db-1`, host port **5433** (5432 was already taken by another project's container on this machine).
- Migrations live in `./drizzle` (generated SQL), applied with `npm run db:migrate`. Schema changes always go: edit `schema.ts` → `npm run db:generate` → `npm run db:migrate`.

## Decisions made (were open questions, now resolved)
- **Admin seed** — lives in `src/db/seed.ts`, run manually (`npm run db:seed`). Reads `ADMIN_EMAIL`/`ADMIN_PASSWORD` from `.env`, hashes via `src/features/auth`'s `hashPassword`, idempotent (skips if an admin already exists), refuses to overwrite a non-admin user already holding that email.
- **AI settings storage** — a `settings` table (see above), not an env var — it has to be mutable at runtime from the admin UI, which an env var can't be without a redeploy.

## Production swap (later)
Point `DATABASE_URL` at a **Neon** Postgres connection string instead of the local Docker container. No schema/dialect changes needed — Neon is Postgres-compatible and Drizzle is already configured for the `postgresql` dialect.

## Depends on
Nothing internal — this is the base layer.
