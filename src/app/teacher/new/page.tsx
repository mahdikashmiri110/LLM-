import { Suspense } from "react";
import { SubmitButton } from "@/components/submit-button";
import { createProjectAction } from "../actions";

async function ErrorBanner({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="alert alert-error">
      {error}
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
      <h1 className="h1">New project</h1>

      <Suspense fallback={null}>
        <ErrorBanner searchParams={searchParams} />
      </Suspense>

      <form action={createProjectAction} className="flex flex-col gap-4">
        <label className="field">
          Title
          <input name="title" required className="input" />
        </label>
        <label className="field">
          Requirements
          <textarea
            name="requirements"
            required
            rows={4}
            className="input"
          />
        </label>
        <label className="field">
          Links
          <input name="links" className="input" />
        </label>
        <label className="field">
          Field of study
          <input name="field" className="input" />
        </label>
        <label className="field">
          Deadline
          <input
            type="datetime-local"
            name="deadline"
            required
            className="input"
          />
        </label>
        <SubmitButton
          pendingText="Creating…"
          className="btn btn-primary"
        >
          Create
        </SubmitButton>
      </form>
    </div>
  );
}
