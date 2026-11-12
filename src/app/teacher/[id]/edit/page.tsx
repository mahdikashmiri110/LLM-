import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/auth/guard";
import { listOwnProjects } from "@/features/projects";
import { SubmitButton } from "@/components/submit-button";
import { updateProjectAction } from "../../actions";

// Personalized page: it reads the session and the database on every request, so it
// is allowed to block instead of being validated for instant navigation (see layout).
export const instant = false;

async function ErrorBanner({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="alert alert-error">
      {error}
    </p>
  );
}

function toDatetimeLocal(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default async function EditProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireRole("teacher");
  const { id } = await params;
  const projectId = Number(id);

  const own = await listOwnProjects(session.userId);
  const project = own.find((p) => p.id === projectId);
  if (!project) {
    notFound();
  }

  return (
    <div className="flex max-w-lg flex-col gap-6">
      <h1 className="h1">Edit project</h1>

      <Suspense fallback={null}>
        <ErrorBanner searchParams={searchParams} />
      </Suspense>

      <form action={updateProjectAction} className="flex flex-col gap-4">
        <input type="hidden" name="id" value={project.id} />
        <label className="field">
          Title
          <input
            name="title"
            required
            defaultValue={project.title}
            className="input"
          />
        </label>
        <label className="field">
          Requirements
          <textarea
            name="requirements"
            required
            rows={4}
            defaultValue={project.requirements ?? ""}
            className="input"
          />
        </label>
        <label className="field">
          Links
          <input
            name="links"
            defaultValue={project.links ?? ""}
            className="input"
          />
        </label>
        <label className="field">
          Field of study
          <input
            name="field"
            defaultValue={project.field ?? ""}
            className="input"
          />
        </label>
        <label className="field">
          Deadline
          <input
            type="datetime-local"
            name="deadline"
            required
            defaultValue={toDatetimeLocal(project.deadline)}
            className="input"
          />
        </label>
        <SubmitButton className="btn btn-primary">
          Save
        </SubmitButton>
      </form>
    </div>
  );
}
