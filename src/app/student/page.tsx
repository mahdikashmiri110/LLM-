import Link from "next/link";
import { listPublishedProjects } from "@/features/projects";

// Personalized page: it reads the session and the database on every request, so it
// is allowed to block instead of being validated for instant navigation (see layout).
export const instant = false;

export default async function BrowseProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ field?: string }>;
}) {
  const { field } = await searchParams;
  const projects = await listPublishedProjects(field ? { field } : undefined);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="h1">Projects</h1>

      <form method="get" className="flex items-end gap-2">
        <label className="field">
          Field of study
          <input
            name="field"
            defaultValue={field ?? ""}
            placeholder="e.g. Computer Science"
            className="input"
          />
        </label>
        <button
          type="submit"
          className="btn btn-primary"
        >
          Filter
        </button>
        {field && (
          <Link href="/student" className="btn btn-quiet">
            Clear
          </Link>
        )}
      </form>

      <ul className="flex flex-col gap-3">
        {projects.map((p) => (
          <li key={p.id} className="panel">
            <Link href={`/student/${p.id}`} className="link text-lg font-semibold no-underline hover:underline">
              {p.title}
            </Link>
            <div className="mt-1 text-sm text-muted">
              {p.field && <span className="mr-3">{p.field}</span>}
              <span>Deadline: {p.deadline.toLocaleString()}</span>
            </div>
          </li>
        ))}
        {projects.length === 0 && (
          <li className="py-8 text-center text-muted">
            No published projects{field ? ` in "${field}"` : ""} yet.
          </li>
        )}
      </ul>
    </div>
  );
}
