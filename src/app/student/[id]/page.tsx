import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/auth/guard";
import { listPublishedProjects } from "@/features/projects";
import { listOwnSubmissions, MAX_SUBMISSION_FILE_BYTES } from "@/features/submissions";
import { getAiSettings } from "@/features/ai";
import { AiHelpWidget } from "../ai-help-widget";
import { SubmitWorkForm } from "../submit-work-form";

async function ErrorBanner({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
      {decodeURIComponent(error)}
    </p>
  );
}

async function SuccessBanner({ searchParams }: { searchParams: Promise<{ success?: string }> }) {
  const { success } = await searchParams;
  if (!success) return null;
  return (
    <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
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
      <Link href="/student" className="text-sm text-blue-600 hover:underline">
        ← Back to browse
      </Link>
      <h1 className="text-2xl font-semibold text-neutral-900">{project.title}</h1>
      <div className="flex flex-wrap gap-4 text-sm text-neutral-500">
        {project.field && <span>Field: {project.field}</span>}
        <span>Deadline: {project.deadline.toLocaleString()}</span>
      </div>
      <div>
        <h2 className="text-sm font-medium text-neutral-700">Requirements</h2>
        <p className="mt-1 whitespace-pre-wrap text-neutral-900">{project.requirements}</p>
      </div>
      {project.links && (
        <div>
          <h2 className="text-sm font-medium text-neutral-700">Links</h2>
          <p className="mt-1 text-neutral-900">{project.links}</p>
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
          <div className="rounded-md border border-neutral-200 bg-white p-4">
            <p className="text-sm text-neutral-700">
              You already submitted work for this project on {existing.date.toLocaleString()}.
            </p>
            <Link href="/student/submissions" className="mt-2 inline-block text-sm text-blue-600 hover:underline">
              View your results →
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
