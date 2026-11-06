import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/auth/guard";
import { listOwnProjects } from "@/features/projects";
import { listSubmissionsByProject } from "@/features/submissions";

export default async function ProjectSubmissionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireRole("teacher");
  const { id } = await params;
  const projectId = Number(id);

  const own = await listOwnProjects(session.userId);
  const project = own.find((p) => p.id === projectId);
  if (!project) {
    notFound();
  }

  const submissions = await listSubmissionsByProject(session.userId, projectId);

  return (
    <div className="flex flex-col gap-6">
      <Link href="/teacher" className="text-sm text-blue-600 hover:underline">
        ← Back to my projects
      </Link>
      <h1 className="text-2xl font-semibold text-neutral-900">Submissions for &quot;{project.title}&quot;</h1>

      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-neutral-500">
            <th className="py-2">Student</th>
            <th className="py-2">Title</th>
            <th className="py-2">Submitted</th>
            <th className="py-2">Status</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody>
          {submissions.map((s) => (
            <tr key={s.id} className="border-b border-neutral-100">
              <td className="py-2">
                {s.user?.name} {s.user?.lastName}
              </td>
              <td className="py-2">{s.title}</td>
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
              <td className="py-2 text-right">
                <Link href={`/teacher/${project.id}/submissions/${s.id}`} className="text-blue-600 hover:underline">
                  Review
                </Link>
              </td>
            </tr>
          ))}
          {submissions.length === 0 && (
            <tr>
              <td colSpan={5} className="py-4 text-center text-neutral-400">
                No submissions yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
