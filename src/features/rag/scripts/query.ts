// Usage: npm run rag:query -- "<question>" [topK] [sourceType]
// Prints the retrieved chunks and the prompt that *would* be sent to a model.
// No model is called.
import { retrieve, buildRagPrompt, closeRagDb } from "../index";

async function main() {
  const [question, topK, sourceType] = process.argv.slice(2);
  if (!question) {
    throw new Error('Usage: npm run rag:query -- "<question>" [topK] [sourceType]');
  }

  const chunks = await retrieve(question, { topK: topK ? Number(topK) : undefined, sourceType });

  console.log(`Retrieved ${chunks.length} chunk(s):\n`);
  for (const c of chunks) {
    console.log(`  ${c.score.toFixed(3)}  ${c.document.title} #${c.chunkIndex}  — ${c.content.slice(0, 80).replace(/\n/g, " ")}…`);
  }

  const { prompt } = buildRagPrompt(question, chunks);
  console.log("\n----- prompt (not sent anywhere) -----\n");
  console.log(prompt);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(closeRagDb);
