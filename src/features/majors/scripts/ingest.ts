// Usage:
//   npm run majors:ingest                    all programs (unchanged ones are skipped)
//   npm run majors:ingest -- <slug> [...]    only these programs
//   npm run majors:ingest -- --force         re-embed even if unchanged
//   npm run majors:ingest -- --prune         list DB programs whose file is gone
//   npm run majors:ingest -- --prune --yes   ...and delete them
//
// Validates every file first and refuses to ingest anything if one is invalid,
// so a typo can't leave the database half-updated.
import { closeRagDb } from "@/features/rag/db";
import { getEmbedder } from "@/features/rag/embedder";
import { loadProgramFiles } from "../load-files";
import { ingestProgram, findOrphanPrograms, deletePrograms } from "../ingest";

async function main() {
  const args = process.argv.slice(2);
  const flags = new Set(args.filter((a) => a.startsWith("--")));
  const only = args.filter((a) => !a.startsWith("--"));

  const results = await loadProgramFiles();
  const invalid = results.filter((r) => !r.ok);
  if (invalid.length) {
    for (const r of invalid) if (!r.ok) console.error(`invalid ${r.file}:\n  - ${r.errors.join("\n  - ")}`);
    throw new Error(`${invalid.length} invalid file(s) — run npm run majors:validate. Nothing was ingested.`);
  }
  const files = results.flatMap((r) => (r.ok ? [r] : []));

  const unknown = only.filter((slug) => !files.some((f) => f.program.slug === slug));
  if (unknown.length) throw new Error(`no data file for: ${unknown.join(", ")}`);
  const selected = only.length ? files.filter((f) => only.includes(f.program.slug)) : files;

  console.log(`Embedder: ${await getEmbedder().identify()}`);
  let ingested = 0;
  for (const { program, raw } of selected) {
    const started = Date.now();
    const r = await ingestProgram(program, raw, { force: flags.has("--force") });
    if (r.status === "ingested") ingested++;
    console.log(
      `  ${r.status.padEnd(9)} ${program.slug}${r.status === "ingested" ? `  (${r.chunks} chunks, ${Date.now() - started} ms)` : ""}${program.isDemo ? "  DEMO" : ""}`
    );
  }
  console.log(`${selected.length} program(s): ${ingested} ingested, ${selected.length - ingested} unchanged.`);

  if (flags.has("--prune")) {
    const orphans = await findOrphanPrograms(files.map((f) => f.program.slug));
    if (!orphans.length) console.log("Prune: no programs without a data file.");
    else if (!flags.has("--yes")) {
      console.log(`Prune: ${orphans.length} program(s) in the database have no data file:`);
      for (const o of orphans) console.log(`  ${o.slug}`);
      console.log("Re-run with --prune --yes to delete them (and their chunks).");
    } else {
      await deletePrograms(orphans.map((o) => o.id));
      console.log(`Prune: deleted ${orphans.map((o) => o.slug).join(", ")}`);
    }
  }
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(closeRagDb);
