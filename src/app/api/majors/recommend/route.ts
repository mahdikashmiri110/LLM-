import { getSession } from "@/features/auth/session";
import { recommend, recommendRequestSchema } from "@/features/majors";
import { logRecommendation } from "@/features/majors/logging";
import { rateLimit } from "@/lib/rate-limit";

// POST /api/majors/recommend — body: { profile, question?, consentToLog? }
// (see src/features/majors/profile.ts). Logged-in students only.
//
// The proxy (src/proxy.ts) only guards page routes, so this handler checks the
// session itself and answers 401/403 as JSON instead of redirecting.

const MAX_BODY_BYTES = 16 * 1024; // the largest valid request is ~4 KB of text
const PER_MINUTE = Number(process.env.MAJORS_RATE_LIMIT_PER_MINUTE ?? 10);

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Sign in to use the recommender." }, { status: 401 });
  if (session.position !== "student") {
    return Response.json({ error: "The recommender is for student accounts." }, { status: 403 });
  }

  // Keyed by account, not IP: students on one school network share an IP.
  const limit = rateLimit(`recommend:user:${session.userId}`, PER_MINUTE, 60_000);
  if (!limit.allowed) {
    return Response.json(
      { error: "Too many requests. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return Response.json({ error: "Request is too large." }, { status: 413 });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  const parsed = recommendRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Some answers are invalid.",
        issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      },
      { status: 400 }
    );
  }

  try {
    const result = await recommend(parsed.data);
    // Only with the student's consent, and without anything identifying them.
    await logRecommendation(parsed.data.consentToLog, parsed.data.question, result);
    return Response.json(result);
  } catch (e) {
    console.error("Major recommender failed", e);
    return Response.json(
      { error: "The recommender is unavailable right now. Please try again later." },
      { status: 503 }
    );
  }
}
