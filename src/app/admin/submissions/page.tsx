import { count } from "drizzle-orm";
import { db } from "@/db";
import { aiUsages } from "@/db/schema";
import { listAllSubmissions } from "@/features/submissions";

// Personalized page: it reads the session and the database on every request, so it
// is allowed to block instead of being validated for instant navigation (see layout).
export const instant = false;

export default async function AllSubmissionsPage() {
  const submissions = await listAllSubmissions();

  const usageCounts = await db
    .select({ submissionId: aiUsages.submissionId, value: count() })
    .from(aiUsages)
    .groupBy(aiUsages.submissionId);
  const usageMap = new Map(usageCounts.map((u) => [u.submissionId, u.value]));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="h1">All submissions</h1>
      <p className="text-sm text-muted">Read-only — scoring belongs to the owning teacher.</p>

      <div className="panel overflow-x-auto p-0">
      <table className="table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Project</th>
              <th>Teacher</th>
              <th>Submitted</th>
              <th>Status</th>
              <th>AI Usage</th>
            </tr>
          </thead>
          <tbody>
            {submissions.map((s) => (
              <tr key={s.id}>
                <td>
                  {s.user?.name} {s.user?.lastName}
                </td>
                <td>{s.project?.title ?? "—"}</td>
                <td>
                  {s.project?.teacher ? `${s.project.teacher.name} ${s.project.teacher.lastName}` : "—"}
                </td>
                <td>{s.date.toLocaleString()}</td>
                <td>
                  {s.score !== null ? (
                    <span className="rounded-full bg-pine-tint px-2 py-0.5 text-xs text-pine">
                      Scored: {s.score}
                    </span>
                  ) : (
                    <span className="pill pill-neutral">Pending</span>
                  )}
                </td>
                <td>
                  {usageMap.get(s.id) ? (
                    <span className="pill pill-info">
                      {usageMap.get(s.id)} call{usageMap.get(s.id) === 1 ? "" : "s"}
                    </span>
                  ) : (
                    <span className="text-xs text-muted">—</span>
                  )}
                </td>
              </tr>
            ))}
            {submissions.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-muted">
                  No submissions yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
