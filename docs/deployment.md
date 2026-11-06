# Deployment — Plan

Step 24/25 of `plan-full.md`. Hosting platform: **Vercel** (decided). Database: **Neon** Postgres (decided, project not created yet). This doc is the runbook for when both exist — nothing here has been executed against real infrastructure yet.

## Verified, not just assumed: the Neon swap needs zero code changes

`src/db/index.ts` creates the client as `postgres(process.env.DATABASE_URL!)` with no other options. The `postgres` driver (confirmed by reading its source, `node_modules/postgres/cjs/src/index.js`) parses `sslmode` directly out of the connection string's query parameters and configures TLS from it automatically. Neon connection strings always include `?sslmode=require` when copied from its dashboard, so swapping `DATABASE_URL` from the local Docker container to a Neon string is a **pure env var change** — exactly what `src/db/plan.md`'s "Production swap" section already claimed, now verified against the actual driver code rather than taken on faith.

`drizzle.config.ts` reads the same `DATABASE_URL`, so `npm run db:generate`/`db:migrate` work identically against Neon — no separate prod config file needed.

## Full production env var list

Every one of these already exists in `.env`/`.env.example` for local dev. Production values are a mix of "copy the same value" and "needs a real credential that doesn't exist yet."

| Var | Local dev value | Production |
|---|---|---|
| `DATABASE_URL` | local Docker Postgres | **Neon connection string — not created yet** |
| `ADMIN_EMAIL` | `admin@lms.local` | Pick a real admin email before first deploy |
| `ADMIN_PASSWORD` | dev placeholder | **Must be changed** — generate a real strong password, don't reuse the dev one |
| `SESSION_SECRET` | a real random 256-bit hex value | **Generate a separate one for production** — `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Never reuse the dev secret; a leaked dev secret shouldn't be able to forge production sessions. |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` | empty (tracked gap) | **Still blocked — no R2 bucket exists yet** (`src/lib/storage/plan.md`). Bucket also needs the CORS policy below. |
| `GROQ_API_KEY` | set (real key, dev) | Generate a separate production key from console.groq.com rather than reusing the dev one |

Two genuinely blocking gaps remain for a real production deploy: Neon and R2. Both fail loudly and gracefully in the app today (confirmed throughout Steps 11, 24) rather than crashing, so the app *can* technically run in production without them — admin/teacher/project flows work, file upload clearly tells the user it's unconfigured instead of erroring opaquely. The AI key gap is now closed in dev (Groq, switched from the original OpenAI pick) — confirm a separate production Groq key before deploying, same reasoning as `SESSION_SECRET` above.

## R2 bucket setup (once a Cloudflare account exists)

1. Cloudflare dashboard → R2 → create a **private** bucket (e.g. `lms-submissions`) → `R2_BUCKET_NAME`. The Account ID on the R2 overview page → `R2_ACCOUNT_ID`.
2. R2 → Manage API Tokens → create a token with **Object Read & Write**, scoped to that bucket → `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`.
3. Bucket → Settings → **CORS policy**. Required because students upload directly from the browser to a presigned URL (files never pass through the app server, so there's no 1MB Server Action / 4.5MB Vercel body limit — the cap is `MAX_SUBMISSION_FILE_BYTES` in `src/features/submissions`):
   ```json
   [
     {
       "AllowedOrigins": ["http://localhost:3000", "https://<your-prod-domain>"],
       "AllowedMethods": ["PUT", "GET"],
       "AllowedHeaders": ["content-type", "content-length"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```
4. Optional: an object lifecycle rule to clean up files a student uploaded but never finished submitting (the upload happens before the submission row is created).

## Runbook (once a Neon project exists)

1. Create the Neon project, copy its connection string (includes `sslmode=require` already).
2. Set `DATABASE_URL` to that string wherever you're running the next two commands from (local shell is fine — migrations don't need to run on Vercel itself).
3. `npm run db:migrate` — applies both existing migrations (`0000_...`, `0001_...` for `settings`) to the fresh Neon database.
4. `npm run db:seed` — creates the bootstrap admin. **Run this once, manually, after migrating** — it is deliberately not wired into any build/postinstall hook (per `src/db/plan.md`'s existing idempotent design), since Vercel's build step shouldn't be connecting to the database or seeding data as a side effect of every deploy.
5. Confirm: `SELECT * FROM users WHERE position = 'admin';` against the Neon DB shows exactly one row.

## Vercel-specific notes

- Env vars go in the Vercel dashboard (Project → Settings → Environment Variables) or via `vercel env add <NAME> production`. Set every var from the table above, scoped to **Production** (and Preview, if preview deployments should also hit a real — ideally separate — database; mixing preview traffic into the same Neon DB as production is a decision to make explicitly, not a default to fall into).
- `next.config.ts` (`cacheComponents`, `partialPrefetching`, Turbopack CSS loader) is standard Next.js 16 configuration — no Vercel-specific adjustment needed; Vercel is the first-party Next.js host and builds this natively.
- `src/proxy.ts` (the Step 5 role guard, formerly `middleware.ts`) defaults to the Node.js runtime in Next 16 — supported on Vercel with no extra config.
- Nothing in this codebase depends on `docker-compose.yml` at runtime — it's local-dev-only, irrelevant to the Vercel build.

## Not yet decided

- Whether Preview deployments share the production Neon database or get their own (leaning toward a separate branch/DB once Neon's branching feature is in play, but not committed).
- Custom domain / DNS — out of scope until an actual deploy is imminent.
