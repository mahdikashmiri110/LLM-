# docs/ — Plan

## Scope
Non-code reference material only. Nothing here is imported by the app.

## Contents
- `design-system.md` — the color system (primitives + semantic tokens, light/dark, contrast-checked) and lightweight type/spacing/radius starting points for the whole app. Read this before building any screen in `src/app/(admin|teacher|student|auth)`. Not yet applied to any code — it's the reference to paste into `src/app/globals.css` when UI work starts.
- `deployment.md` — Step 24/25 runbook: production env var checklist, the verified (not assumed) Neon connection swap, and Vercel-specific notes. Nothing in it has been executed yet — no Neon project exists.
- `ui-reference/` — wireframes, screenshots, Figma exports. This is what implementers look at when building screens for `src/app/admin`, `src/app/teacher`, `src/app/student`, `src/app/login`. Name files by role and screen, e.g. `teacher_create-project.png`, `student_submission-detail.png`, `admin_user-management.png`. Populated (Step 23, plan-full.md) with real screenshots of every built screen across all three roles, captured headlessly via Playwright against seeded demo data — not hand-drawn wireframes, since the screens were built directly rather than designed first.
- Architecture / decision notes (e.g. an `ARCHITECTURE.md` or ADRs) can live directly in this folder if/when they're needed — not created yet, no content to document.

## Not in scope here
- Actual component code (lives in `src/app/*`, `src/features/*`).
- Data model documentation (lives in `src/db/plan.md`).
