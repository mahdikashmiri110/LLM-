import { eq } from "drizzle-orm";
import { generateText } from "ai";
import { groq } from "@ai-sdk/groq";
import { db } from "@/db";
import { aiUsages, submissions } from "@/db/schema";
import { getAiSettings } from "./settings";
import { AiDisabledError, AiNotConfiguredError, SubmissionNotFoundError } from "./help";
import { setAiFeedback } from "@/features/submissions";

const USAGE_DETAIL = "Automatic AI feedback generation";

export async function generateAiFeedback(submissionId: number): Promise<string> {
  const settings = await getAiSettings();
  if (!settings.aiEnabled) {
    throw new AiDisabledError();
  }
  if (!settings.aiModel) {
    throw new AiNotConfiguredError();
  }

  const submission = await db.query.submissions.findFirst({
    where: eq(submissions.id, submissionId),
    with: { project: true },
  });
  if (!submission) {
    throw new SubmissionNotFoundError();
  }

  // This app has no file-content extraction yet (and R2 isn't even configured
  // — see src/lib/storage/plan.md), so the AI never actually reads what the
  // student submitted. Feedback is based only on the project's stated
  // requirements and the submission's own metadata. The prompt says so
  // explicitly rather than pretending the AI reviewed real work.
  const prompt = [
    "You are giving brief feedback on a student's project submission.",
    `Project title: ${submission.project?.title ?? "Unknown"}`,
    `Project requirements: ${submission.project?.requirements ?? "None provided"}`,
    `Submission title: ${submission.title}`,
    submission.fieldOfStudy ? `Field of study: ${submission.fieldOfStudy}` : "",
    "",
    "You have not been given the actual file contents, only this metadata. Give 2-4 sentences of general, encouraging feedback framed around whether the submission title and field suggest it addresses the stated requirements, and remind the student a teacher will review the actual work.",
  ]
    .filter(Boolean)
    .join("\n");

  const result = await generateText({
    model: groq(settings.aiModel),
    prompt,
  });

  await setAiFeedback(submissionId, result.text);
  await db.insert(aiUsages).values({
    submissionId,
    aiModel: settings.aiModel,
    usageDetail: USAGE_DETAIL,
    used: true,
  });

  return result.text;
}
