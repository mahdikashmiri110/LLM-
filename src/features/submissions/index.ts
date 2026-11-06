import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { submissions, projects } from "@/db/schema";
import { getDownloadUrl } from "@/lib/storage";

export class SubmissionNotFoundError extends Error {
  constructor() {
    super("Submission not found.");
  }
}

export class ProjectNotFoundError extends Error {
  constructor() {
    super("Project not found.");
  }
}

export class ProjectNotAvailableError extends Error {
  constructor() {
    super("This project is not available for submission.");
  }
}

export class DeadlinePassedError extends Error {
  constructor() {
    super("The deadline for this project has passed.");
  }
}

export class DuplicateSubmissionError extends Error {
  constructor() {
    super("You have already submitted work for this project.");
  }
}

export class NotSubmissionReviewerError extends Error {
  constructor() {
    super("You do not have permission to review this submission.");
  }
}

// Files go straight from the browser to R2 via a presigned URL, so this is the
// only place the cap lives — no server body limit is involved anymore.
export const MAX_SUBMISSION_FILE_BYTES = 100 * 1024 * 1024; // 100 MB

export function submissionKeyPrefix(studentId: number, projectId: number): string {
  return `submissions/${studentId}/${projectId}-`;
}

export function buildSubmissionKey(studentId: number, projectId: number, fileName: string): string {
  const safeName = fileName.replace(/[^A-Za-z0-9._-]/g, "_").slice(-150) || "file";
  return `${submissionKeyPrefix(studentId, projectId)}${Date.now()}-${safeName}`;
}

// Create takes an already-uploaded object `file` key as a plain string — the
// upload itself is the caller's job (via src/lib/storage), never this module's.
// This keeps create/list/score fully usable with no R2 credentials configured.
const submissionInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  projectId: z.number().int().positive(),
  file: z.string().trim().min(1, "File is required"),
  fieldOfStudy: z
    .string()
    .trim()
    .optional()
    .or(z.literal("")),
});

export type SubmissionInput = z.input<typeof submissionInputSchema>;

// Split out so callers that need to upload a file first (src/app/student)
// can check eligibility *before* paying the cost of an upload, instead of
// uploading and only then discovering the project was unavailable, past its
// deadline, or already submitted to.
export async function assertCanSubmit(studentId: number, projectId: number): Promise<void> {
  const project = await db.query.projects.findFirst({ where: eq(projects.id, projectId) });
  if (!project || !project.publishDate) {
    throw new ProjectNotAvailableError();
  }
  if (project.deadline.getTime() <= Date.now()) {
    throw new DeadlinePassedError();
  }

  const existing = await db.query.submissions.findFirst({
    where: and(eq(submissions.projectId, projectId), eq(submissions.userId, studentId)),
  });
  if (existing) {
    throw new DuplicateSubmissionError();
  }
}

export async function createSubmission(studentId: number, input: SubmissionInput) {
  const data = submissionInputSchema.parse(input);
  await assertCanSubmit(studentId, data.projectId);

  try {
    const [submission] = await db
      .insert(submissions)
      .values({
        title: data.title,
        projectId: data.projectId,
        userId: studentId,
        file: data.file,
        fieldOfStudy: data.fieldOfStudy || null,
      })
      .returning();
    return submission;
  } catch (e) {
    // A concurrent submit won the race past assertCanSubmit; the unique index
    // (submissions_project_user_unique) rejected this one.
    if (isUniqueViolation(e)) throw new DuplicateSubmissionError();
    throw e;
  }
}

// Postgres unique_violation. Drizzle may wrap the driver error, so check its cause too.
function isUniqueViolation(e: unknown): boolean {
  for (let err = e; err instanceof Error; err = err.cause) {
    if ((err as { code?: unknown }).code === "23505") return true;
  }
  return false;
}

async function getSubmissionForReview(teacherId: number, submissionId: number) {
  const submission = await db.query.submissions.findFirst({
    where: eq(submissions.id, submissionId),
    with: { project: true },
  });
  if (!submission) {
    throw new SubmissionNotFoundError();
  }
  if (!submission.project || submission.project.teacherId !== teacherId) {
    throw new NotSubmissionReviewerError();
  }
  return submission;
}

const scoreInputSchema = z.object({
  score: z.coerce.number().min(0),
  feedback: z.string().trim().min(1, "Feedback is required"),
});

export type ScoreInput = z.input<typeof scoreInputSchema>;

export async function scoreSubmission(teacherId: number, submissionId: number, input: ScoreInput) {
  await getSubmissionForReview(teacherId, submissionId);
  const data = scoreInputSchema.parse(input);

  const [updated] = await db
    .update(submissions)
    .set({ score: data.score.toString(), feedback: data.feedback })
    .where(eq(submissions.id, submissionId))
    .returning();

  return updated;
}

// Written here per the plan ("aiFeedback is written here once generated"),
// but generating the text is src/features/ai's job (Step 17/19), not this one's.
export async function setAiFeedback(submissionId: number, aiFeedback: string) {
  const [updated] = await db
    .update(submissions)
    .set({ aiFeedback })
    .where(eq(submissions.id, submissionId))
    .returning();
  if (!updated) {
    throw new SubmissionNotFoundError();
  }
  return updated;
}

export async function listSubmissionsByProject(teacherId: number, projectId: number) {
  const project = await db.query.projects.findFirst({ where: eq(projects.id, projectId) });
  if (!project) {
    throw new ProjectNotFoundError();
  }
  if (project.teacherId !== teacherId) {
    throw new NotSubmissionReviewerError();
  }

  return db.query.submissions.findMany({
    where: eq(submissions.projectId, projectId),
    with: { user: true },
    orderBy: (s, { desc }) => [desc(s.createdAt)],
  });
}

export async function listOwnSubmissions(studentId: number) {
  return db.query.submissions.findMany({
    where: eq(submissions.userId, studentId),
    with: { project: true },
    orderBy: (s, { desc }) => [desc(s.createdAt)],
  });
}

export async function listAllSubmissions() {
  return db.query.submissions.findMany({
    with: { project: { with: { teacher: true } }, user: true },
    orderBy: (s, { desc }) => [desc(s.createdAt)],
  });
}

// The one function in this module that touches storage — isolated so every
// other function above remains fully testable with no R2 credentials.
export async function getSubmissionFileUrl(submission: { file: string | null }): Promise<string | null> {
  if (!submission.file) {
    return null;
  }
  return getDownloadUrl(submission.file);
}
