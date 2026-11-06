# src/features/auth/ — Plan

## Scope
Authentication/authorization business logic only — no UI (UI is `src/app/login`, `src/app/admin|teacher|student` layouts).

## Responsibilities
- **Password hashing/verification** for `users.password` (e.g. bcrypt).
- **Session issuing** — encode the user's id + `position` (e.g. signed cookie or JWT); provide logout/clear.
- **Role guard helper(s)** — `requireRole` usable from Server Components/Actions/Route Handlers, plus `verifySessionToken` directly for `src/proxy.ts` (which has no `next/headers` cookie jar to call `requireRole` with) — reject requests where the session's `position` doesn't match the folder (`admin`/`teacher`/`student`).
- **Admin bootstrap** — on app startup (or a one-off seed script), check whether a `users` row with `position = 'admin'` exists; if not, create one from `ADMIN_EMAIL` and `ADMIN_PASSWORD` (hash the password before insert). This is the *only* path by which an admin account is ever created — there is no admin sign-up UI and no admin create/remove button anywhere, including in `src/app/admin`.

## Env vars (added Step 1)
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- A session-signing secret (e.g. `SESSION_SECRET` / `AUTH_SECRET`)

## Depends on
`src/db` (`users` table, `position` enum: student/admin/teacher).

## Consumed by
`src/app/login` (login/logout), and the layout/middleware of `src/app/admin`, `src/app/teacher`, `src/app/student` for role guarding.
