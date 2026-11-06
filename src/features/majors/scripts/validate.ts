// Usage: npm run majors:validate
// Checks every data/programs/*.json against the program file format
// (src/features/majors/program-file.ts). Exits with code 1 if any file is invalid.
import { loadProgramFiles, PROGRAMS_DIR } from "../load-files";

async function main() {
  const results = await loadProgramFiles();
  const bad = results.filter((r) => !r.ok);

  for (const r of results) {
    if (r.ok) console.log(`  ok    ${r.file}${r.program.isDemo ? "  (DEMO)" : ""}`);
    else {
      console.log(`  FAIL  ${r.file}`);
      for (const e of r.errors) console.log(`          - ${e}`);
    }
  }
  console.log(`\n${results.length} files in ${PROGRAMS_DIR}: ${results.length - bad.length} valid, ${bad.length} invalid.`);
  if (bad.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
