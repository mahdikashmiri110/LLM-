import { requireRole } from "@/features/auth/guard";
import { listOwnSubmissions } from "@/features/submissions";

// Personalized page: it reads the session and the database on every request, so it
// is allowed to block instead of being validated for instant navigation (see layout).
export const instant = false;

export default async function MyResultsPage() {
  const session = await requireRole("student");
  const submissions = await listOwnSubmissions(session.userId);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="h1">My results</h1>

      <ul className="flex flex-col gap-4">
        {submissions.map((s) => (
          <li key={s.id} className="panel">
            <div className="flex items-center justify-between">
              <span className="font-medium text-ink">{s.title}</span>
              {s.score !== null ? (
                <span className="rounded-full bg-pine-tint px-2 py-0.5 text-xs text-pine">
                  Scored: {s.score}
                </span>
              ) : (
                <span className="pill pill-neutral">
                  Pending review
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-muted">
              <span>Project: {s.project?.title ?? "—"}</span>
              <span>Submitted {s.date.toLocaleString()}</span>
            </div>
            {s.feedback && (
              <div className="mt-2">
                <h3 className="text-xs font-medium text-muted">Teacher feedback</h3>
                <p className="text-sm text-ink">{s.feedback}</p>
              </div>
            )}
            {s.aiFeedback && (
              <div className="mt-2">
                <h3 className="text-xs font-medium text-muted">AI feedback</h3>
                <p className="text-sm text-ink">{s.aiFeedback}</p>
              </div>
            )}
          </li>
        ))}
        {submissions.length === 0 && (
          <li className="py-8 text-center text-muted">You haven&apos;t submitted anything yet.</li>
        )}
      </ul>
    </div>
  );
}
