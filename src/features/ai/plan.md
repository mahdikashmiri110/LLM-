# src/features/ai/ — Plan

## Scope
AI integration business logic only — no UI (UI is `src/app/student` for the help assistant, `src/app/teacher` for viewing AI feedback, `src/app/admin` for model/feature settings).

## Entity fields (table: `ai_usages`)
`id`, `submissionId` (→ `submissions.id`), `aiModel`, `usageDetail`, `used` (boolean).

## Responsibilities
- **Admin-configurable AI settings** — which AI model is active, and a site-wide enable/disable toggle for AI help and AI feedback. Persisted in the `settings` table (see "Decisions made" below).
- **Student-facing AI help** — an assistant a student can consult while working on a submission. Every call logs an `ai_usages` row: `submissionId`, `aiModel`, `usageDetail` (free-text description of what was asked/used), `used = true`.
- **AI feedback generation** — after a student submits, optionally run the configured AI model against the submission and write the result into `submissions.aiFeedback` (that column lives in, and is written via, `src/features/submissions`).
- Both features must check the admin's enable/disable toggle before running.

## Decisions made (were open questions, now resolved)
- **Provider/SDK** — Groq, via the Vercel AI SDK (`ai` + `@ai-sdk/groq`). Originally picked OpenAI (Step 17); switched to Groq for cheaper/faster inference. `GROQ_API_KEY` is set. Default model `openai/gpt-oss-20b` (Groq's cheap/fast tier) — the admin AI-settings form's placeholder reflects this, but the field stays free text, so any Groq model id works.
- **Settings storage** — the `settings` table in `src/db/schema.ts` (see `src/db/plan.md`), not an env var, since it has to be admin-toggleable at runtime.

## Depends on
`src/db` (`ai_usages`, `submissions`, `settings`), Groq (external provider).

## Consumed by
`src/app/student` (help assistant), `src/app/teacher` / `src/app/admin` (viewing AI feedback / usage), `src/app/admin` (settings toggle).
