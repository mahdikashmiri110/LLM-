"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { requireRole } from "@/features/auth/guard";
import {
  createProject,
  updateProject,
  deleteProject,
  publishProject,
  ProjectNotFoundError,
  NotProjectOwnerError,
  DeadlineInPastError,
  type ProjectInput,
} from "@/features/projects";
import {
  scoreSubmission,
  SubmissionNotFoundError,
  NotSubmissionReviewerError,
} from "@/features/submissions";

function readProjectInput(formData: FormData): ProjectInput {
  return {
    title: String(formData.get("title") ?? ""),
    requirements: String(formData.get("requirements") ?? ""),
    links: String(formData.get("links") ?? ""),
    deadline: String(formData.get("deadline") ?? ""),
    field: String(formData.get("field") ?? ""),
  };
}

export async function createProjectAction(formData: FormData) {
  const session = await requireRole("teacher");
  const input = readProjectInput(formData);

  try {
    await createProject(session.userId, input);
  } catch (e) {
    if (e instanceof ZodError) {
      redirect(`/teacher/new?error=${encodeURIComponent(e.issues[0]?.message ?? "Invalid input")}`);
    }
    throw e;
  }

  revalidatePath("/teacher");
  redirect("/teacher?success=created");
}

export async function updateProjectAction(formData: FormData) {
  const session = await requireRole("teacher");
  const id = Number(formData.get("id"));
  const input = readProjectInput(formData);

  try {
    await updateProject(session.userId, id, input);
  } catch (e) {
    if (e instanceof ZodError) {
      redirect(`/teacher/${id}/edit?error=${encodeURIComponent(e.issues[0]?.message ?? "Invalid input")}`);
    }
    if (e instanceof NotProjectOwnerError || e instanceof ProjectNotFoundError) {
      redirect("/teacher?error=not-found");
    }
    throw e;
  }

  revalidatePath("/teacher");
  redirect("/teacher?success=updated");
}

export async function publishProjectAction(formData: FormData) {
  const session = await requireRole("teacher");
  const id = Number(formData.get("id"));

  try {
    await publishProject(session.userId, id);
  } catch (e) {
    if (e instanceof DeadlineInPastError) {
      redirect("/teacher?error=deadline-passed");
    }
    if (e instanceof NotProjectOwnerError || e instanceof ProjectNotFoundError) {
      redirect("/teacher?error=not-found");
    }
    throw e;
  }

  revalidatePath("/teacher");
  redirect("/teacher?success=published");
}

export async function deleteProjectAction(formData: FormData) {
  const session = await requireRole("teacher");
  const id = Number(formData.get("id"));

  try {
    await deleteProject(session.userId, id);
  } catch (e) {
    if (e instanceof NotProjectOwnerError || e instanceof ProjectNotFoundError) {
      redirect("/teacher?error=not-found");
    }
    throw e;
  }

  revalidatePath("/teacher");
  redirect("/teacher?success=deleted");
}

export async function scoreSubmissionAction(formData: FormData) {
  const session = await requireRole("teacher");
  const projectId = Number(formData.get("projectId"));
  const submissionId = Number(formData.get("submissionId"));
  const score = String(formData.get("score") ?? "");
  const feedback = String(formData.get("feedback") ?? "");

  try {
    await scoreSubmission(session.userId, submissionId, { score, feedback });
  } catch (e) {
    if (e instanceof ZodError) {
      redirect(
        `/teacher/${projectId}/submissions/${submissionId}?error=${encodeURIComponent(
          e.issues[0]?.message ?? "Invalid input"
        )}`
      );
    }
    if (e instanceof NotSubmissionReviewerError || e instanceof SubmissionNotFoundError) {
      redirect(`/teacher/${projectId}/submissions?error=not-found`);
    }
    throw e;
  }

  revalidatePath(`/teacher/${projectId}/submissions`);
  redirect(`/teacher/${projectId}/submissions/${submissionId}?success=scored`);
}
