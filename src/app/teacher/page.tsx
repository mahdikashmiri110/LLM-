import { Suspense } from "react";
import Link from "next/link";
import { count } from "drizzle-orm";
import { db } from "@/db";
import { submissions } from "@/db/schema";
import { requireRole } from "@/features/auth/guard";
import { listOwnProjects } from "@/features/projects";
import { SubmitButton } from "@/components/submit-button";
import { publishProjectAction, deleteProjectAction } from "./actions";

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
      <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
        {ERROR_MESSAGES[error] ?? decodeURIComponent(error)}
      </p>
    );
  }
  if (success) {
    return (
      <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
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
        <h1 className="text-2xl font-semibold text-neutral-900">My Projects</h1>
        <Link
          href="/teacher/new"
          className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          New Project
        </Link>
      </div>

      <Suspense fallback={null}>
        <Banner searchParams={searchParams} />
      </Suspense>

      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-neutral-500">
            <th className="py-2">Title</th>
            <th className="py-2">Field</th>
            <th className="py-2">Deadline</th>
            <th className="py-2">Status</th>
            <th className="py-2">Submissions</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody>
          {projects.map((p) => (
            <tr key={p.id} className="border-b border-neutral-100">
              <td className="py-2">{p.title}</td>
              <td className="py-2">{p.field ?? "—"}</td>
              <td className="py-2">{p.deadline.toLocaleDateString()}</td>
              <td className="py-2">
                {p.publishDate ? (
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700">Published</span>
                ) : (
                  <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-500">Draft</span>
                )}
              </td>
              <td className="py-2">
                <Link href={`/teacher/${p.id}/submissions`} className="text-blue-600 hover:underline">
                  {countMap.get(p.id) ?? 0}
                </Link>
              </td>
              <td className="py-2 text-right">
                <div className="flex items-center justify-end gap-3">
                  <Link href={`/teacher/${p.id}/edit`} className="text-blue-600 hover:underline">
                    Edit
                  </Link>
                  {!p.publishDate && (
                    <form action={publishProjectAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <SubmitButton pendingText="Publishing…" className="text-green-600 hover:underline disabled:opacity-50">
                        Publish
                      </SubmitButton>
                    </form>
                  )}
                  <form action={deleteProjectAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <SubmitButton pendingText="Deleting…" className="text-red-600 hover:underline disabled:opacity-50">
                      Delete
                    </SubmitButton>
                  </form>
                </div>
              </td>
            </tr>
          ))}
          {projects.length === 0 && (
            <tr>
              <td colSpan={6} className="py-4 text-center text-neutral-400">
                No projects yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
