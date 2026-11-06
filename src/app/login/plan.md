# src/app/login/ — Plan

## Scope
Authentication only — the login page (URL `/login`) and a logout action. Students can self-register at `/signup` (`src/app/signup`, added with the major recommender): it always creates a **student** account (the role is fixed in the action, never read from the form), then sends them to `/login?success=registered`. The admin is still only seeded from `.env`, and teachers are still created by the admin.

This was originally planned as a route-group folder `(auth)`. Corrected to a plain `login` folder: Next.js route groups (parens) don't contribute a URL segment, but this folder's own plan always specified literal redirect targets `/admin`, `/teacher`, `/student` — a plain folder is what actually produces `/login` as a real path, and there was no shared-layout-without-shared-prefix need that would have justified the route-group form here.

## What lives here
- **Login** (`page.tsx`) — single form (email + password) shared by all three roles.
- **Logout** — a server action (no dedicated page/URL needed); clears the session. Callable from any future page's nav once one exists.
- **Post-login redirect** — route to `/admin`, `/teacher`, or `/student` based on the authenticated user's `position`.

## Not in scope here
- Admin bootstrap logic (checking/creating the seeded admin from `ADMIN_EMAIL`/`ADMIN_PASSWORD`) — that's business logic in `src/features/auth`, not a route.
- Password hashing, session issuing, role guard helpers — also `src/features/auth`. This folder only calls into it.

## Depends on
`src/features/auth`.
