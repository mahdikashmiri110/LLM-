import { requireRole } from "@/features/auth/guard";
import { listOwnSubmissions } from "@/features/submissions";

export default async function MyResultsPage() {
  const session = await requireRole("student");
  const submissions = await listOwnSubmissions(session.userId);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">My Results</h1>

      <ul className="flex flex-col gap-4">
        {submissions.map((s) => (
          <li key={s.id} className="rounded-md border border-neutral-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="font-medium text-neutral-900">{s.title}</span>
              {s.score !== null ? (
                <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-700">
                  Scored: {s.score}
                </span>
              ) : (
                <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-500">
                  Pending review
                </span>
              )}
            </div>
            <div className="mt-1 text-sm text-neutral-500">
              Project: {s.project?.title ?? "—"} · Submitted {s.date.toLocaleString()}
            </div>
            {s.feedback && (
              <div className="mt-2">
                <h3 className="text-xs font-medium text-neutral-500">Teacher feedback</h3>
                <p className="text-sm text-neutral-900">{s.feedback}</p>
              </div>
            )}
            {s.aiFeedback && (
              <div className="mt-2">
                <h3 className="text-xs font-medium text-neutral-500">AI feedback</h3>
                <p className="text-sm text-neutral-900">{s.aiFeedback}</p>
              </div>
            )}
          </li>
        ))}
        {submissions.length === 0 && (
          <li className="py-4 text-center text-neutral-400">You haven&apos;t submitted anything yet.</li>
        )}
      </ul>
    </div>
  );
}
