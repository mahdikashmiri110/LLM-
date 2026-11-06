# src/app/student/ — Plan

## Scope
Student-only routes/pages only (URL prefix `/student`). No business logic here — that lives in `src/features/*`.

## Who gets here
`users.position === 'student'`. Student accounts are created by the admin (see `src/app/admin/plan.md`) or by the student at `/signup`. `/student/majors` is the major recommender (`src/features/majors`; API `POST /api/majors/recommend`).

## What lives here
- **Browse projects** — list published projects (`projects.publishDate` set/passed), filterable by `field` and sortable by `deadline`. Backed by `src/features/projects`.
- **Project detail** — view a single project's `requirements`, `links`, `deadline`, `field` before deciding to submit.
- **Submit work** — create a `submission` for a picked project: `title`, `fieldOfStudy`, file upload (goes to Cloudflare R2 via `src/lib/storage`). Backed by `src/features/submissions`.
- **AI help** — optional AI assistant available while working on a submission; every use is logged to `ai_usages` (`aiModel`, `used`, `usageDetail`) tied to the student's submission. Backed by `src/features/ai`. Only available if admin has it enabled.
- **My results** — after review, see own `score`, teacher `feedback`, and `aiFeedback` for each submission.

## Guarding
A `layout.tsx` in this folder needs a check (via `proxy.ts` and/or the layout itself) rejecting any session where `position !== 'student'`. A student may only read/write their own submissions (`submissions.userId === self`) and may only read projects, never edit them.

## Depends on
`src/features/projects` (read), `src/features/submissions` (create/read own), `src/features/ai` (help + usage logging), `src/lib/storage` (file upload).
