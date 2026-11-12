import { listAllProjects } from "@/features/projects";

// Personalized page: it reads the session and the database on every request, so it
// is allowed to block instead of being validated for instant navigation (see layout).
export const instant = false;

export default async function AllProjectsPage() {
  const projects = await listAllProjects();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="h1">All projects</h1>
      <p className="text-sm text-muted">Read-only — editing belongs to the owning teacher.</p>

      <div className="panel overflow-x-auto p-0">
      <table className="table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Teacher</th>
              <th>Field</th>
              <th>Deadline</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => (
              <tr key={p.id}>
                <td>{p.title}</td>
                <td>
                  {p.teacher ? `${p.teacher.name} ${p.teacher.lastName}` : "—"}
                </td>
                <td>{p.field ?? "—"}</td>
                <td>{p.deadline.toLocaleDateString()}</td>
                <td>
                  {p.publishDate ? (
                    <span className="pill pill-info">Published</span>
                  ) : (
                    <span className="pill pill-neutral">Draft</span>
                  )}
                </td>
              </tr>
            ))}
            {projects.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-muted">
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
