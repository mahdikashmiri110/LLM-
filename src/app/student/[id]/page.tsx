import { Suspense } from "react";
import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/auth/guard";
import { listPublishedProjects } from "@/features/projects";
import { listOwnSubmissions, MAX_SUBMISSION_FILE_BYTES } from "@/features/submissions";
import { getAiSettings } from "@/features/ai";
import { AiHelpWidget } from "../ai-help-widget";
import { SubmitWorkForm } from "../submit-work-form";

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

async function SuccessBanner({ searchParams }: { searchParams: Promise<{ success?: string }> }) {
  const { success } = await searchParams;
  if (!success) return null;
  return (
    <p role="status" className="alert alert-success">
      Submitted successfully.
    </p>
  );
}

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const session = await requireRole("student");
  const { id } = await params;
  const projectId = Number(id);

  const projects = await listPublishedProjects();
  const project = projects.find((p) => p.id === projectId);
  if (!project) {
    notFound();
  }

  const ownSubmissions = await listOwnSubmissions(session.userId);
  const existing = ownSubmissions.find((s) => s.projectId === projectId);
  const aiSettings = await getAiSettings();

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <BackLink href="/student">Back to projects</BackLink>
      <h1 className="h1">{project.title}</h1>
      <div className="flex flex-wrap gap-4 text-sm text-muted">
        {project.field && <span>Field: {project.field}</span>}
        <span>Deadline: {project.deadline.toLocaleString()}</span>
      </div>
      <div>
        <h2 className="text-sm font-medium text-ink-soft">Requirements</h2>
        <p className="mt-1 whitespace-pre-wrap text-ink">{project.requirements}</p>
      </div>
      {project.links && (
        <div>
          <h2 className="text-sm font-medium text-ink-soft">Links</h2>
          <p className="mt-1 text-ink">{project.links}</p>
        </div>
      )}

      <Suspense fallback={null}>
        <ErrorBanner searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <SuccessBanner searchParams={searchParams} />
      </Suspense>

      {existing ? (
        <div className="flex flex-col gap-4">
          <div className="panel">
            <p className="text-sm text-ink-soft">
              You already submitted work for this project on {existing.date.toLocaleString()}.
            </p>
            <Link href="/student/submissions" className="link mt-2 inline-block text-sm">
              View your results
            </Link>
          </div>
          {aiSettings.aiEnabled && <AiHelpWidget submissionId={existing.id} />}
        </div>
      ) : (
        <SubmitWorkForm projectId={project.id} maxFileBytes={MAX_SUBMISSION_FILE_BYTES} />
      )}
    </div>
  );
}
