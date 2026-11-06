# src/app/teacher/ — Plan

## Scope
Teacher-only routes/pages only (URL prefix `/teacher`). No business logic here — that lives in `src/features/*`.

## Who gets here
`users.position === 'teacher'`. Teacher accounts are created by the admin (see `src/app/admin/plan.md`) — there is no self-registration.

## What lives here
- **Project management** — create/edit a project: `title`, `requirements`, `links`, `deadline`, `field`. Publish it (`publishDate`) so it becomes visible to students. Backed by `src/features/projects`.
- **My projects** — list of projects owned by the logged-in teacher (`projects.teacherId === self`), with submission counts per project.
- **Review submissions** — for a given project, list its submissions; open one to view the uploaded file, enter `score` + `feedback`, and view the AI-generated `aiFeedback` as a reference. Backed by `src/features/submissions`, file viewed via `src/lib/storage`.

## Guarding
A `layout.tsx` in this folder needs a check (via `proxy.ts` and/or the layout itself) rejecting any session where `position !== 'teacher'`. A teacher may only read/write projects and submissions where `teacherId`/the submission's project owner matches their own user id.

## Depends on
`src/features/projects` (CRUD), `src/features/submissions` (review/score/feedback), `src/lib/storage` (viewing uploaded files), read-only awareness of `src/features/ai` (AI feedback display only — no AI settings here, that's admin-only).
