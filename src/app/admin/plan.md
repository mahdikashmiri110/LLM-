# src/app/admin/ — Plan

## Scope
Admin-only routes/pages only (URL prefix `/admin`). No business logic here — that lives in `src/features/*`.

## Who gets here
`users.position === 'admin'`. There is exactly one admin account, created at bootstrap from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env` (see `src/features/auth/plan.md`) — never created or removed through this UI.

## What lives here
- **Dashboard** — overview: counts of teachers, students, projects, submissions.
- **User management** — list/create/remove **teacher** accounts and list/create/remove **student** accounts. Backed by `src/features/users`. The admin account itself is not manageable from here.
- **AI settings** — choose/toggle the active AI model, enable/disable AI help and AI feedback features site-wide. Backed by `src/features/ai`.
- **Oversight views** — read-only lists of all projects and all submissions across every teacher (no editing from here; editing belongs to the teacher's own pages).

## Guarding
A `layout.tsx` in this folder needs a check (via `proxy.ts` and/or the layout itself) that rejects any request where the session's `position !== 'admin'`, using the role guard helper from `src/features/auth`.

## Depends on
`src/features/users`, `src/features/ai`, read-only use of `src/features/projects` and `src/features/submissions`.
