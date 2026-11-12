import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/auth/guard";
import { listOwnProjects } from "@/features/projects";
import { listSubmissionsByProject } from "@/features/submissions";

// Personalized page: it reads the session and the database on every request, so it
// is allowed to block instead of being validated for instant navigation (see layout).
export const instant = false;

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
      <BackLink href="/teacher">Back to my projects</BackLink>
      <h1 className="h1">Submissions for &quot;{project.title}&quot;</h1>

      <div className="panel overflow-x-auto p-0">
      <table className="table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Title</th>
              <th>Submitted</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {submissions.map((s) => (
              <tr key={s.id}>
                <td>
                  {s.user?.name} {s.user?.lastName}
                </td>
                <td>{s.title}</td>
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
                <td className="text-right">
                  <Link href={`/teacher/${project.id}/submissions/${s.id}`} className="link">
                    Review
                  </Link>
                </td>
              </tr>
            ))}
            {submissions.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-muted">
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
