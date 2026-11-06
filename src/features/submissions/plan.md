# src/features/submissions/ — Plan

## Scope
`Submission` entity business logic only — no UI (UI is `src/app/student` for creating/viewing own, `src/app/teacher` for scoring, `src/app/admin` for read-only oversight).

## Entity fields (table: `submissions`)
`id`, `title`, `projectId` (→ `projects.id`), `userId` (→ `users.id`, the submitting student), `file`, `score`, `date`, `feedback`, `aiFeedback`, `fieldOfStudy`.

## Responsibilities
- **Create** — a student submits work for a project they picked. The `file` column stores a reference (object key/URL) to the uploaded file; the actual upload is handled by `src/lib/storage`, not here. Resolved: one submission per student per project, hard-enforced (`DuplicateSubmissionError` on a second attempt; a DB unique index catches the concurrent-submit race and is mapped to the same error) — the default assumption this file originally floated as undecided.
- **Score + feedback** — the owning teacher (the teacher of the submission's project) sets `score` (numeric) and `feedback` (text).
- **AI feedback** — `aiFeedback` (text) is written here once generated, but the generation itself is `src/features/ai`'s job, not this folder's.
- **List**:
  - By project (teacher, to review all submissions for one of their projects).
  - Own (student, to see their own submission history/results).
  - All (admin, read-only).

## Depends on
`src/db` (`submissions`, `projects`, `users` tables), `src/lib/storage` (resolving the `file` reference to a viewable/downloadable URL), `src/features/ai` (for triggering/receiving AI feedback).

## Consumed by
`src/app/student` (create/view own), `src/app/teacher` (review/score/feedback), `src/app/admin` (read-only).
