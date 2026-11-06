import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/auth/guard";
import {
  listSubmissionsByProject,
  getSubmissionFileUrl,
  ProjectNotFoundError,
  NotSubmissionReviewerError,
} from "@/features/submissions";
import { SubmitButton } from "@/components/submit-button";
import { scoreSubmissionAction } from "../../../actions";

const ERROR_MESSAGES: Record<string, string> = {
  "not-found": "That submission could not be found.",
};

async function ErrorBanner({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
      {ERROR_MESSAGES[error] ?? decodeURIComponent(error)}
    </p>
  );
}

async function SuccessBanner({ searchParams }: { searchParams: Promise<{ success?: string }> }) {
  const { success } = await searchParams;
  if (!success) return null;
  return (
    <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
      Score saved.
    </p>
  );
}

async function FileLink({ submission }: { submission: { file: string | null } }) {
  if (!submission.file) {
    return <p className="text-sm text-neutral-400">No file attached.</p>;
  }
  let url: string | null;
  try {
    url = await getSubmissionFileUrl(submission);
  } catch {
    return (
      <p className="text-sm text-amber-600">
        File storage is not configured yet — cannot generate a download link.
      </p>
    );
  }
  return (
    <a href={url ?? undefined} target="_blank" rel="noreferrer" className="text-sm text-blue-600 hover:underline">
      Download submitted file
    </a>
  );
}

export default async function ReviewSubmissionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; submissionId: string }>;
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const session = await requireRole("teacher");
  const { id, submissionId } = await params;
  const projectId = Number(id);

  // A non-owned or nonexistent project must look identical to the caller —
  // a 404, not a 500 — same as every other ownership boundary in this app.
  let submissions;
  try {
    submissions = await listSubmissionsByProject(session.userId, projectId);
  } catch (e) {
    if (e instanceof ProjectNotFoundError || e instanceof NotSubmissionReviewerError) {
      notFound();
    }
    throw e;
  }

  const submission = submissions.find((s) => s.id === Number(submissionId));
  if (!submission) {
    notFound();
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Link href={`/teacher/${projectId}/submissions`} className="text-sm text-blue-600 hover:underline">
        ← Back to submissions
      </Link>
      <h1 className="text-2xl font-semibold text-neutral-900">{submission.title}</h1>
      <div className="text-sm text-neutral-500">
        By {submission.user?.name} {submission.user?.lastName} · Submitted {submission.date.toLocaleString()}
        {submission.fieldOfStudy && <> · {submission.fieldOfStudy}</>}
      </div>

      <Suspense fallback={<p className="text-sm text-neutral-400">Resolving file link…</p>}>
        <FileLink submission={submission} />
      </Suspense>

      {submission.aiFeedback && (
        <div className="rounded-md border border-violet-200 bg-violet-50 p-4">
          <h2 className="text-sm font-medium text-violet-700">AI feedback (reference)</h2>
          <p className="mt-1 text-sm text-neutral-900">{submission.aiFeedback}</p>
        </div>
      )}

      <Suspense fallback={null}>
        <ErrorBanner searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <SuccessBanner searchParams={searchParams} />
      </Suspense>

      <form
        action={scoreSubmissionAction}
        className="flex flex-col gap-4 rounded-md border border-neutral-200 bg-white p-4"
      >
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="submissionId" value={submission.id} />
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Score
          <input
            type="number"
            name="score"
            min="0"
            step="0.01"
            required
            defaultValue={submission.score ?? ""}
            className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Feedback
          <textarea
            name="feedback"
            required
            rows={4}
            defaultValue={submission.feedback ?? ""}
            className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
          />
        </label>
        <SubmitButton
          pendingText="Saving…"
          className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Save score
        </SubmitButton>
      </form>
    </div>
  );
}
