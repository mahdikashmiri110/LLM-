// Usage: npm run rag:ingest -- <file> [sourceType] [sourceId] [title]
// Plain text / markdown only for now — PDF/DOCX extraction isn't built yet.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ingestDocument, closeRagDb } from "../index";

async function main() {
  const [file, sourceType = "file", sourceId, title] = process.argv.slice(2);
  if (!file) {
    throw new Error("Usage: npm run rag:ingest -- <file> [sourceType] [sourceId] [title]");
  }

  const text = await readFile(file, "utf8");
  const result = await ingestDocument({
    sourceType,
    sourceId: sourceId ?? path.resolve(file),
    title: title ?? path.basename(file),
    text,
    metadata: { path: path.resolve(file) },
  });

  console.log(JSON.stringify(result));
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(closeRagDb);
