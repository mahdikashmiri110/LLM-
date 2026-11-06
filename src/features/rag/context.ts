import type { RetrievedChunk } from "./retrieve";
import { MAX_CONTEXT_CHARS } from "./config";

export type BuiltContext = {
  text: string; // numbered sources, ready to drop into a prompt
  used: RetrievedChunk[]; // chunks that fit in the budget, in order — [n] maps to used[n-1]
};

/**
 * Formats retrieved chunks as numbered sources within a character budget.
 * Chunks are taken best-first and the first one that doesn't fit stops the
 * list, so the context never ends mid-chunk.
 */
export function buildContext(chunks: RetrievedChunk[], maxChars: number = MAX_CONTEXT_CHARS): BuiltContext {
  const used: RetrievedChunk[] = [];
  const parts: string[] = [];
  let length = 0;

  for (const chunk of chunks) {
    const part = `[${used.length + 1}] ${chunk.document.title} (part ${chunk.chunkIndex + 1})\n${chunk.content}`;
    if (length + part.length > maxChars) break;
    parts.push(part);
    used.push(chunk);
    length += part.length + 2;
  }

  return { text: parts.join("\n\n"), used };
}

/**
 * Builds the final grounded prompt. Deliberately stops here: nothing in
 * src/features/rag calls a model. When wiring this up, pass the returned
 * string to generateText (src/features/ai) — or swap it for system/user
 * messages — and keep `used` to show citations alongside the answer.
 */
export function buildRagPrompt(question: string, chunks: RetrievedChunk[], maxChars?: number) {
  const context = buildContext(chunks, maxChars);

  const prompt = context.used.length
    ? [
        "Answer the question using only the sources below. Cite sources inline as [n].",
        "If the sources don't contain the answer, say so instead of guessing.",
        "",
        "Sources:",
        context.text,
        "",
        `Question: ${question}`,
      ].join("\n")
    : [
        "No relevant course material was found for this question.",
        "Say that you couldn't find it in the course material rather than guessing.",
        "",
        `Question: ${question}`,
      ].join("\n");

  return { prompt, sources: context.used };
}
