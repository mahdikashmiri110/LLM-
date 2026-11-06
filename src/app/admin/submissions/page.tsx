import { count } from "drizzle-orm";
import { db } from "@/db";
import { aiUsages } from "@/db/schema";
import { listAllSubmissions } from "@/features/submissions";

export default async function AllSubmissionsPage() {
  const submissions = await listAllSubmissions();

  const usageCounts = await db
    .select({ submissionId: aiUsages.submissionId, value: count() })
    .from(aiUsages)
    .groupBy(aiUsages.submissionId);
  const usageMap = new Map(usageCounts.map((u) => [u.submissionId, u.value]));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">All Submissions</h1>
      <p className="text-sm text-neutral-500">Read-only — scoring belongs to the owning teacher.</p>

      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-neutral-500">
            <th className="py-2">Student</th>
            <th className="py-2">Project</th>
            <th className="py-2">Teacher</th>
            <th className="py-2">Submitted</th>
            <th className="py-2">Status</th>
            <th className="py-2">AI Usage</th>
          </tr>
        </thead>
        <tbody>
          {submissions.map((s) => (
            <tr key={s.id} className="border-b border-neutral-100">
              <td className="py-2">
                {s.user?.name} {s.user?.lastName}
              </td>
              <td className="py-2">{s.project?.title ?? "—"}</td>
              <td className="py-2">
                {s.project?.teacher ? `${s.project.teacher.name} ${s.project.teacher.lastName}` : "—"}
              </td>
              <td className="py-2">{s.date.toLocaleString()}</td>
              <td className="py-2">
                {s.score !== null ? (
                  <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-700">
                    Scored: {s.score}
                  </span>
                ) : (
                  <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-500">Pending</span>
                )}
              </td>
              <td className="py-2">
                {usageMap.get(s.id) ? (
                  <span className="rounded-full bg-violet-50 px-2 py-0.5 text-xs text-violet-700">
                    {usageMap.get(s.id)} call{usageMap.get(s.id) === 1 ? "" : "s"}
                  </span>
                ) : (
                  <span className="text-xs text-neutral-400">—</span>
                )}
              </td>
            </tr>
          ))}
          {submissions.length === 0 && (
            <tr>
              <td colSpan={6} className="py-4 text-center text-neutral-400">
                No submissions yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
