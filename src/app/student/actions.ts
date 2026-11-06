"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { requireRole } from "@/features/auth/guard";
import { getUploadUrl, fileExists } from "@/lib/storage";
import {
  createSubmission,
  assertCanSubmit,
  buildSubmissionKey,
  submissionKeyPrefix,
  MAX_SUBMISSION_FILE_BYTES,
  ProjectNotAvailableError,
  DeadlinePassedError,
  DuplicateSubmissionError,
} from "@/features/submissions";
import {
  askAiForHelp,
  generateAiFeedback,
  AiDisabledError,
  AiNotConfiguredError,
  SubmissionNotFoundError,
  NotSubmissionOwnerError,
} from "@/features/ai";

export type UploadUrlResult = { uploadUrl: string; key: string } | { error: string };

// Step 1 of a submission: the browser asks for a presigned PUT URL, uploads
// the file straight to R2 with it, then calls submitWorkAction with the key.
// Eligibility is checked here, before any upload, so a student never uploads
// a large file for a submission that's about to be rejected anyway.
export async function requestUploadUrlAction(input: {
  projectId: number;
  fileName: string;
  contentType: string;
  size: number;
}): Promise<UploadUrlResult> {
  const session = await requireRole("student");
  const { projectId, fileName, size } = input;
  const contentType = input.contentType || "application/octet-stream";

  if (!Number.isInteger(size) || size <= 0) {
    return { error: "A file is required." };
  }
  if (size > MAX_SUBMISSION_FILE_BYTES) {
    return { error: `File is too large (max ${MAX_SUBMISSION_FILE_BYTES / 1024 / 1024} MB).` };
  }

  try {
    await assertCanSubmit(session.userId, projectId);
  } catch (e) {
    if (e instanceof ProjectNotAvailableError) return { error: "This project is not available for submission." };
    if (e instanceof DeadlinePassedError) return { error: "The deadline has passed." };
    if (e instanceof DuplicateSubmissionError) return { error: "You have already submitted work for this project." };
    throw e;
  }

  const key = buildSubmissionKey(session.userId, projectId, fileName);
  try {
    const uploadUrl = await getUploadUrl(key, contentType, size);
    return { uploadUrl, key };
  } catch (e) {
    console.error("Failed to create R2 upload URL", e);
    return { error: "File storage is not configured yet. Please contact the administrator." };
  }
}

export async function submitWorkAction(formData: FormData) {
  const session = await requireRole("student");
  const projectId = Number(formData.get("projectId"));
  const title = String(formData.get("title") ?? "");
  const fieldOfStudy = String(formData.get("fieldOfStudy") ?? "");
  const fileKey = String(formData.get("fileKey") ?? "");

  // The key comes from the client, so only accept one this student could have
  // been issued for this project, and only once the object actually exists.
  if (!fileKey.startsWith(submissionKeyPrefix(session.userId, projectId))) {
    redirect(`/student/${projectId}?error=${encodeURIComponent("A file is required.")}`);
  }

  let uploaded = false;
  try {
    uploaded = await fileExists(fileKey);
  } catch (e) {
    console.error("Failed to verify uploaded file in R2", e);
    redirect(
      `/student/${projectId}?error=${encodeURIComponent(
        "File storage is not configured yet. Please contact the administrator."
      )}`
    );
  }
  if (!uploaded) {
    redirect(`/student/${projectId}?error=${encodeURIComponent("The file upload did not complete. Please try again.")}`);
  }

  let submission;
  try {
    submission = await createSubmission(session.userId, { title, projectId, file: fileKey, fieldOfStudy });
  } catch (e) {
    if (e instanceof ZodError) {
      redirect(`/student/${projectId}?error=${encodeURIComponent(e.issues[0]?.message ?? "Invalid input")}`);
    }
    if (e instanceof ProjectNotAvailableError) {
      redirect(`/student/${projectId}?error=${encodeURIComponent("This project is not available for submission.")}`);
    }
    if (e instanceof DeadlinePassedError) {
      redirect(`/student/${projectId}?error=${encodeURIComponent("The deadline has passed.")}`);
    }
    if (e instanceof DuplicateSubmissionError) {
      redirect(`/student/${projectId}?error=${encodeURIComponent("You have already submitted work for this project.")}`);
    }
    throw e;
  }

  // Best-effort: AI feedback is explicitly "optional" per the plan — disabled,
  // unconfigured, or a failed provider call must never block a successful
  // submission. Swallow any failure here on purpose.
  try {
    await generateAiFeedback(submission.id);
  } catch {
    // intentionally ignored
  }

  revalidatePath(`/student/${projectId}`);
  revalidatePath("/student/submissions");
  redirect(`/student/${projectId}?success=submitted`);
}

export type AskAiState = { answer?: string; error?: string };

// Unlike every action above, this one returns data to render in place (the
// AI's answer) instead of redirecting with a flash message — a redirect
// would mean stuffing arbitrary-length AI text into a URL query string,
// which doesn't fit. Paired with useActionState in a Client Component.
export async function askAiForHelpAction(_prevState: AskAiState, formData: FormData): Promise<AskAiState> {
  const session = await requireRole("student");
  const submissionId = Number(formData.get("submissionId"));
  const prompt = String(formData.get("prompt") ?? "");

  try {
    const answer = await askAiForHelp(session.userId, submissionId, prompt);
    return { answer };
  } catch (e) {
    if (e instanceof ZodError) {
      return { error: e.issues[0]?.message ?? "Invalid input" };
    }
    if (e instanceof AiDisabledError) {
      return { error: "AI help is currently disabled by the administrator." };
    }
    if (e instanceof AiNotConfiguredError) {
      return { error: "AI help is not configured yet." };
    }
    if (e instanceof SubmissionNotFoundError || e instanceof NotSubmissionOwnerError) {
      return { error: "Submission not found." };
    }
    return { error: "Something went wrong asking the AI for help. Please try again." };
  }
}
