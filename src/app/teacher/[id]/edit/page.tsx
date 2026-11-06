import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/auth/guard";
import { listOwnProjects } from "@/features/projects";
import { SubmitButton } from "@/components/submit-button";
import { updateProjectAction } from "../../actions";

async function ErrorBanner({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
      {decodeURIComponent(error)}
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
      <h1 className="text-2xl font-semibold text-neutral-900">Edit Project</h1>

      <Suspense fallback={null}>
        <ErrorBanner searchParams={searchParams} />
      </Suspense>

      <form action={updateProjectAction} className="flex flex-col gap-4">
        <input type="hidden" name="id" value={project.id} />
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Title
          <input
            name="title"
            required
            defaultValue={project.title}
            className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Requirements
          <textarea
            name="requirements"
            required
            rows={4}
            defaultValue={project.requirements ?? ""}
            className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Links
          <input
            name="links"
            defaultValue={project.links ?? ""}
            className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Field of study
          <input
            name="field"
            defaultValue={project.field ?? ""}
            className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Deadline
          <input
            type="datetime-local"
            name="deadline"
            required
            defaultValue={toDatetimeLocal(project.deadline)}
            className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
          />
        </label>
        <SubmitButton className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
          Save
        </SubmitButton>
      </form>
    </div>
  );
}
