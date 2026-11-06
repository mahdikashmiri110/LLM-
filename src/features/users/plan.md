# src/features/users/ — Plan

## Scope
Admin-driven user management business logic only (teacher & student accounts) — no UI (UI is `src/app/admin`).

## Responsibilities
- **Create** a teacher or student account (admin-only action): `name`, `lastName`, `email`, `password` (hashed before insert), `position` set to `'teacher'` or `'student'`.
- **List** teachers / students, each with basic info and counts of their related projects/submissions.
- **Remove** a teacher or student account.
  - Removing a teacher cascades to their `projects` (DB FK `projects.teacher_id` is `ON DELETE CASCADE`), which in turn cascades to those projects' `submissions`.
  - Removing a student cascades to their `submissions` (`submissions.user_id` is `ON DELETE CASCADE`).
  - These cascades are already wired in the DB — **surface a clear warning in the admin UI before deleting**, since this is destructive and not reversible from the app.
- The **admin** account itself is never created or removed here — it only exists via the bootstrap flow in `src/features/auth`.

## Depends on
`src/db` (`users` table).

## Consumed by
`src/app/admin` (user management screens).
