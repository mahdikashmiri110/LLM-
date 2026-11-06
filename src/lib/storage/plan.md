# src/lib/storage/ — Plan

## Scope
File storage integration only — Cloudflare R2. No business logic beyond upload/download/delete; no UI.

## Responsibilities
- A thin client wrapper around Cloudflare R2 (S3-compatible API): upload a file, get a signed/download URL for a stored file, delete a file.
- This is the only place in the codebase that talks to R2 directly — everything else (e.g. `src/features/submissions`) goes through this wrapper.

## Env vars (added to `.env`/`.env.example` Step 11, still empty — no real bucket yet)
- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`
- (`R2_PUBLIC_URL` was removed — `getDownloadUrl` always returns a signed URL, since submissions are private)

## Upload flow (direct-to-R2)
Student uploads go browser → R2 directly, never through our server (Server Actions cap bodies at 1MB, Vercel at 4.5MB):
1. `requestUploadUrlAction` (src/app/student) checks eligibility + size, then calls `getUploadUrl(key, contentType, contentLength)` — a presigned PUT whose signature covers content-type and content-length.
2. The browser PUTs the file to that URL (`src/app/student/submit-work-form.tsx`, with progress).
3. `submitWorkAction` verifies the key's prefix belongs to this student/project and that `fileExists(key)`, then creates the submission row.

Requires a CORS policy on the bucket allowing PUT from the app origin — see `docs/deployment.md`. `uploadFile` remains for server-side uploads but isn't used by submissions anymore.

## Notes
- No local-disk fallback is planned — if R2 keys aren't available yet during early development, that's a blocker to flag, not something to silently work around with a stub that later needs replacing.

## Depends on
External Cloudflare R2 account/bucket (not created yet).

## Consumed by
`src/features/submissions` (storing/retrieving the uploaded file for a submission).
