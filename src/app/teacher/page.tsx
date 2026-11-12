import { Suspense } from "react";
import Link from "next/link";
import { count } from "drizzle-orm";
import { db } from "@/db";
import { submissions } from "@/db/schema";
import { requireRole } from "@/features/auth/guard";
import { listOwnProjects } from "@/features/projects";
import { SubmitButton } from "@/components/submit-button";
import { publishProjectAction, deleteProjectAction } from "./actions";

// Personalized page: it reads the session and the database on every request, so it
// is allowed to block instead of being validated for instant navigation (see layout).
export const instant = false;

const ERROR_MESSAGES: Record<string, string> = {
  "not-found": "That project could not be found.",
  "deadline-passed": "Cannot publish — the deadline has already passed. Edit it first.",
};
const SUCCESS_MESSAGES: Record<string, string> = {
  created: "Project created.",
  updated: "Project updated.",
  published: "Project published — now visible to students.",
  deleted: "Project deleted.",
};

async function Banner({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const { error, success } = await searchParams;
  if (error) {
    return (
      <p role="alert" className="alert alert-error">
        {ERROR_MESSAGES[error] ?? error}
      </p>
    );
  }
  if (success) {
    return (
      <p role="status" className="alert alert-success">
        {SUCCESS_MESSAGES[success] ?? "Done."}
      </p>
    );
  }
  return null;
}

export default async function TeacherProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const session = await requireRole("teacher");
  const projects = await listOwnProjects(session.userId);

  const counts = await db
    .select({ projectId: submissions.projectId, value: count() })
    .from(submissions)
    .groupBy(submissions.projectId);
  const countMap = new Map(counts.map((c) => [c.projectId, c.value]));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="h1">My projects</h1>
        <Link
          href="/teacher/new"
          className="btn btn-primary btn-sm"
        >New project</Link>
      </div>

      <Suspense fallback={null}>
        <Banner searchParams={searchParams} />
      </Suspense>

      <div className="panel overflow-x-auto p-0">
      <table className="table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Field</th>
              <th>Deadline</th>
              <th>Status</th>
              <th>Submissions</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => (
              <tr key={p.id}>
                <td>{p.title}</td>
                <td>{p.field ?? "—"}</td>
                <td>{p.deadline.toLocaleDateString()}</td>
                <td>
                  {p.publishDate ? (
                    <span className="pill pill-info">Published</span>
                  ) : (
                    <span className="pill pill-neutral">Draft</span>
                  )}
                </td>
                <td>
                  <Link href={`/teacher/${p.id}/submissions`} className="link">
                    {countMap.get(p.id) ?? 0}
                  </Link>
                </td>
                <td className="text-right">
                  <div className="flex items-center justify-end gap-3">
                    <Link href={`/teacher/${p.id}/edit`} className="link">
                      Edit
                    </Link>
                    {!p.publishDate && (
                      <form action={publishProjectAction}>
                        <input type="hidden" name="id" value={p.id} />
                        <SubmitButton pendingText="Publishing…" className="link text-pine disabled:opacity-50">
                          Publish
                        </SubmitButton>
                      </form>
                    )}
                    <form action={deleteProjectAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <SubmitButton pendingText="Deleting…" className="link text-clay hover:text-clay disabled:opacity-50">
                        Delete
                      </SubmitButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {projects.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-muted">
                  No projects yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
