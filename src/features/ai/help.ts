import { eq } from "drizzle-orm";
import { generateText } from "ai";
import { groq } from "@ai-sdk/groq";
import { z } from "zod";
import { db } from "@/db";
import { aiUsages, submissions } from "@/db/schema";
import { getAiSettings } from "./settings";

export class AiDisabledError extends Error {
  constructor() {
    super("AI features are currently disabled by the administrator.");
  }
}

export class AiNotConfiguredError extends Error {
  constructor() {
    super("No AI model is configured yet.");
  }
}

export class SubmissionNotFoundError extends Error {
  constructor() {
    super("Submission not found.");
  }
}

export class NotSubmissionOwnerError extends Error {
  constructor() {
    super("This submission does not belong to you.");
  }
}

const USAGE_DETAIL_MAX_LENGTH = 200;

const promptInputSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(1, "Enter a question first.")
    .max(2000, "Question is too long (max 2000 characters)."),
});

// Logs only on a successful call — a blocked (disabled/unconfigured) or
// failed call never reaches the insert, so "used = true" always means the
// student actually got a response, not just that they tried.
export async function askAiForHelp(studentId: number, submissionId: number, rawPrompt: string): Promise<string> {
  const { prompt } = promptInputSchema.parse({ prompt: rawPrompt });

  const settings = await getAiSettings();
  if (!settings.aiEnabled) {
    throw new AiDisabledError();
  }
  if (!settings.aiModel) {
    throw new AiNotConfiguredError();
  }

  const submission = await db.query.submissions.findFirst({ where: eq(submissions.id, submissionId) });
  if (!submission) {
    throw new SubmissionNotFoundError();
  }
  if (submission.userId !== studentId) {
    throw new NotSubmissionOwnerError();
  }

  const result = await generateText({
    model: groq(settings.aiModel),
    prompt,
  });

  await db.insert(aiUsages).values({
    submissionId,
    aiModel: settings.aiModel,
    usageDetail: prompt.slice(0, USAGE_DETAIL_MAX_LENGTH),
    used: true,
  });

  return result.text;
}
