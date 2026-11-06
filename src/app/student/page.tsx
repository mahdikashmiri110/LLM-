import Link from "next/link";
import { listPublishedProjects } from "@/features/projects";

export default async function BrowseProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ field?: string }>;
}) {
  const { field } = await searchParams;
  const projects = await listPublishedProjects(field ? { field } : undefined);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">Browse Projects</h1>

      <form method="get" className="flex items-end gap-2">
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Field of study
          <input
            name="field"
            defaultValue={field ?? ""}
            placeholder="e.g. Computer Science"
            className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
          />
        </label>
        <button
          type="submit"
          className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Filter
        </button>
        {field && (
          <Link href="/student" className="px-3 py-2 text-sm text-neutral-500 hover:underline">
            Clear
          </Link>
        )}
      </form>

      <ul className="flex flex-col gap-3">
        {projects.map((p) => (
          <li key={p.id} className="rounded-md border border-neutral-200 bg-white p-4">
            <Link href={`/student/${p.id}`} className="text-lg font-medium text-blue-600 hover:underline">
              {p.title}
            </Link>
            <div className="mt-1 text-sm text-neutral-500">
              {p.field && <span className="mr-3">{p.field}</span>}
              <span>Deadline: {p.deadline.toLocaleString()}</span>
            </div>
          </li>
        ))}
        {projects.length === 0 && (
          <li className="py-4 text-center text-neutral-400">
            No published projects{field ? ` in "${field}"` : ""} yet.
          </li>
        )}
      </ul>
    </div>
  );
}
