import { Suspense } from "react";
import { SubmitButton } from "@/components/submit-button";
import { createProjectAction } from "../actions";

async function ErrorBanner({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
      {decodeURIComponent(error)}
    </p>
  );
}

export default function NewProjectPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <div className="flex max-w-lg flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">New Project</h1>

      <Suspense fallback={null}>
        <ErrorBanner searchParams={searchParams} />
      </Suspense>

      <form action={createProjectAction} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Title
          <input name="title" required className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900" />
        </label>
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Requirements
          <textarea
            name="requirements"
            required
            rows={4}
            className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Links
          <input name="links" className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900" />
        </label>
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Field of study
          <input name="field" className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900" />
        </label>
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Deadline
          <input
            type="datetime-local"
            name="deadline"
            required
            className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
          />
        </label>
        <SubmitButton
          pendingText="Creating…"
          className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Create
        </SubmitButton>
      </form>
    </div>
  );
}
