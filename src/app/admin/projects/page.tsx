import { listAllProjects } from "@/features/projects";

export default async function AllProjectsPage() {
  const projects = await listAllProjects();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">All Projects</h1>
      <p className="text-sm text-neutral-500">Read-only — editing belongs to the owning teacher.</p>

      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-neutral-500">
            <th className="py-2">Title</th>
            <th className="py-2">Teacher</th>
            <th className="py-2">Field</th>
            <th className="py-2">Deadline</th>
            <th className="py-2">Status</th>
          </tr>
        </thead>
        <tbody>
          {projects.map((p) => (
            <tr key={p.id} className="border-b border-neutral-100">
              <td className="py-2">{p.title}</td>
              <td className="py-2">
                {p.teacher ? `${p.teacher.name} ${p.teacher.lastName}` : "—"}
              </td>
              <td className="py-2">{p.field ?? "—"}</td>
              <td className="py-2">{p.deadline.toLocaleDateString()}</td>
              <td className="py-2">
                {p.publishDate ? (
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700">Published</span>
                ) : (
                  <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-500">Draft</span>
                )}
              </td>
            </tr>
          ))}
          {projects.length === 0 && (
            <tr>
              <td colSpan={5} className="py-4 text-center text-neutral-400">
                No projects yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
