import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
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

// Personalized page: it reads the session and the database on every request, so it
// is allowed to block instead of being validated for instant navigation (see layout).
export const instant = false;

const ERROR_MESSAGES: Record<string, string> = {
  "not-found": "That submission could not be found.",
};

async function ErrorBanner({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="alert alert-error">
      {ERROR_MESSAGES[error] ?? error}
    </p>
  );
}

async function SuccessBanner({ searchParams }: { searchParams: Promise<{ success?: string }> }) {
  const { success } = await searchParams;
  if (!success) return null;
  return (
    <p role="status" className="alert alert-success">
      Score saved.
    </p>
  );
}

async function FileLink({ submission }: { submission: { file: string | null } }) {
  if (!submission.file) {
    return <p className="text-sm text-muted">No file attached.</p>;
  }
  let url: string | null;
  try {
    url = await getSubmissionFileUrl(submission);
  } catch {
    return (
      <p className="text-sm text-saffron-ink">
        File storage is not configured yet — cannot generate a download link.
      </p>
    );
  }
  return (
    <a href={url ?? undefined} target="_blank" rel="noreferrer" className="link text-sm">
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
      <BackLink href={`/teacher/${projectId}/submissions`}>Back to submissions</BackLink>
      <h1 className="h1">{submission.title}</h1>
      <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-muted">
        <span>
          By {submission.user?.name} {submission.user?.lastName}
        </span>
        <span>Submitted {submission.date.toLocaleString()}</span>
        {submission.fieldOfStudy && <span>{submission.fieldOfStudy}</span>}
      </div>

      <Suspense fallback={<p className="text-sm text-muted">Resolving file link…</p>}>
        <FileLink submission={submission} />
      </Suspense>

      {submission.aiFeedback && (
        <div className="panel border-sky/30 bg-sky-tint">
          <h2 className="text-sm font-semibold text-sky-ink">AI feedback (reference)</h2>
          <p className="mt-1 text-sm text-ink">{submission.aiFeedback}</p>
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
        className="flex flex-col gap-4 rounded-md border border-line bg-surface p-4"
      >
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="submissionId" value={submission.id} />
        <label className="field">
          Score
          <input
            type="number"
            name="score"
            min="0"
            step="0.01"
            required
            defaultValue={submission.score ?? ""}
            className="input"
          />
        </label>
        <label className="field">
          Feedback
          <textarea
            name="feedback"
            required
            rows={4}
            defaultValue={submission.feedback ?? ""}
            className="input"
          />
        </label>
        <SubmitButton
          pendingText="Saving…"
          className="btn btn-primary"
        >
          Save score
        </SubmitButton>
      </form>
    </div>
  );
}
