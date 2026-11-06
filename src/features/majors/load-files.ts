import { readdir, readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { programFileSchema, type ProgramFile } from "./program-file";

export const PROGRAMS_DIR = join(process.cwd(), "data", "programs");

export type LoadedFile =
  | { file: string; ok: true; program: ProgramFile; raw: string }
  | { file: string; ok: false; errors: string[] };

/**
 * Reads and validates every data/programs/*.json file. Never throws on bad
 * data — each file comes back as ok (parsed, defaults applied) or with a list
 * of readable errors, so callers can report all problems at once.
 */
export async function loadProgramFiles(dir: string = PROGRAMS_DIR): Promise<LoadedFile[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort();
  const results: LoadedFile[] = [];
  const seenSlugs = new Map<string, string>();

  for (const file of files) {
    const raw = await readFile(join(dir, file), "utf8");
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch (e) {
      results.push({ file, ok: false, errors: [`not valid JSON: ${(e as Error).message}`] });
      continue;
    }

    const parsed = programFileSchema.safeParse(json);
    if (!parsed.success) {
      results.push({
        file,
        ok: false,
        errors: parsed.error.issues.map((i) => `${i.path.join(".") || "(file)"}: ${i.message}`),
      });
      continue;
    }

    const program = parsed.data;
    const errors: string[] = [];
    if (program.slug !== basename(file, ".json")) errors.push(`slug "${program.slug}" must match the file name`);
    const other = seenSlugs.get(program.slug);
    if (other) errors.push(`slug "${program.slug}" is also used by ${other}`);
    seenSlugs.set(program.slug, file);

    results.push(errors.length ? { file, ok: false, errors } : { file, ok: true, program, raw });
  }
  return results;
}
