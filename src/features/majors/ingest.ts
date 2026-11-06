import { createHash } from "node:crypto";
import { eq, inArray, notInArray } from "drizzle-orm";
import { getRagDb } from "@/features/rag/db";
import { getEmbedder } from "@/features/rag/embedder";
import { chunkText } from "@/features/rag/chunker";
import {
  admissionRequirements,
  careers,
  courses,
  faculties,
  faq,
  programCareers,
  programChunks,
  programs,
  programSkills,
  skills,
  type LocalizedText,
} from "./db/schema";
import { FULL_TEXT_CONFIG, PROGRAM_SECTIONS, SUPPORTED_LANGUAGES, type Language, type ProgramSection } from "./config";
import { EXAMS, subjectName } from "./subjects";
import type { ProgramFile } from "./program-file";

// Bump when chunk text generation changes, so every program re-embeds on the
// next ingest even though its data file didn't change.
const CHUNK_FORMAT_VERSION = "2";
const EMBED_BATCH_SIZE = 64;

const SECTION_LABELS: Record<ProgramSection, Record<Language, string>> = {
  overview: { en: "About the program", ru: "О программе", kk: "Бағдарлама туралы" },
  outcomes: { en: "Graduate outcomes", ru: "Результаты обучения", kk: "Оқыту нәтижелері" },
  requirements: { en: "Admission requirements", ru: "Требования к поступлению", kk: "Түсу талаптары" },
  curriculum: { en: "Curriculum", ru: "Учебный план", kk: "Оқу жоспары" },
  careers: { en: "Careers", ru: "Карьера", kk: "Мансап" },
  faq: { en: "Questions and answers", ru: "Вопросы и ответы", kk: "Сұрақтар мен жауаптар" },
};

const TRACK_LABELS = {
  grant: { en: "state grant", ru: "государственный грант", kk: "мемлекеттік грант" },
  paid: { en: "paid places", ru: "платное отделение", kk: "ақылы бөлім" },
  any: { en: "all places", ru: "все места", kk: "барлық орындар" },
} as const;

const TEXT = {
  admission: { en: "Admission", ru: "Поступление", kk: "Қабылдау" },
  minTotal: { en: "minimum total score", ru: "минимальный общий балл", kk: "ең төменгі жалпы балл" },
  subjects: { en: "profile subjects", ru: "профильные предметы", kk: "бейіндік пәндер" },
  or: { en: "or", ru: "или", kk: "немесе" },
} as const;

// The "requirements" section isn't written by hand: it's generated from the
// structured admission rules, so search can match questions like "what score
// do I need for X" and the text can never disagree with the data.
function requirementsText(p: ProgramFile, lang: Language): string | null {
  if (p.admission.length === 0) return null;
  return p.admission
    .map((a) => {
      const examName = EXAMS[a.exam]?.name[lang] ?? a.exam; // "ЕНТ" / "ҰБТ", not "UNT", in Russian/Kazakh text
      const parts = [`${TEXT.admission[lang]} ${a.year} (${examName}, ${TRACK_LABELS[a.track][lang]})`];
      if (a.minTotalScore !== null) parts.push(`${TEXT.minTotal[lang]}: ${a.minTotalScore}`);
      if (a.subjectCombinations.length) {
        const combos = a.subjectCombinations.map((c) => c.map((s) => subjectName(a.exam, s, lang)).join(" + "));
        parts.push(`${TEXT.subjects[lang]}: ${combos.join(` ${TEXT.or[lang]} `)}`);
      }
      return parts.join(": ").replace(/\): /, "): ") + ".";
    })
    .join("\n");
}

function listText(items: { name: LocalizedText }[], lang: Language): string | null {
  const names = items.map((i) => i.name[lang]).filter(Boolean);
  return names.length ? names.join("; ") : null;
}

// Text per (section, language) for one program, before chunking.
function sectionTexts(p: ProgramFile): { section: ProgramSection; language: Language; text: string }[] {
  const out: { section: ProgramSection; language: Language; text: string }[] = [];
  for (const section of PROGRAM_SECTIONS) {
    for (const language of SUPPORTED_LANGUAGES) {
      const generated =
        section === "requirements"
          ? requirementsText(p, language)
          : section === "curriculum"
            ? listText(p.courses, language)
            : section === "careers"
              ? listText(p.careers, language)
              : section === "faq"
                ? p.faq.filter((f) => f.language === language).map((f) => `${f.question}\n${f.answer}`).join("\n\n") || null
                : null;
      // Hand-written section text first, generated text appended.
      const text = [p.sections[section]?.[language], generated].filter(Boolean).join("\n\n");
      if (text.trim()) out.push({ section, language, text });
    }
  }
  return out;
}

export type ChunkDraft = { section: ProgramSection; language: Language; chunkIndex: number; content: string };

/**
 * Splits a program into search chunks. Every chunk starts with the program
 * name, code and section, so a chunk read on its own (by search or by the
 * LLM) still says which program it is about.
 */
export function buildChunks(p: ProgramFile): ChunkDraft[] {
  const drafts: ChunkDraft[] = [];
  for (const { section, language, text } of sectionTexts(p)) {
    const name = p.name[language] ?? p.name.en ?? p.name.ru ?? p.name.kk ?? p.slug;
    const header = `${name}${p.code ? ` (${p.code})` : ""} — ${SECTION_LABELS[section][language]}`;
    // Leave room for the header so header + body stays within the chunk size.
    chunkText(text, { chunkSize: 1000 - header.length - 1, overlap: 150 }).forEach((body, i) =>
      drafts.push({ section, language, chunkIndex: i, content: `${header}\n${body}` })
    );
  }
  return drafts;
}

export type IngestProgramResult =
  | { slug: string; status: "unchanged" }
  | { slug: string; status: "ingested"; chunks: number };

async function embedAll(texts: string[]): Promise<number[][]> {
  const embedder = getEmbedder();
  const vectors: number[][] = [];
  for (let i = 0; i < texts.length; i += EMBED_BATCH_SIZE) {
    vectors.push(...(await embedder.embed(texts.slice(i, i + EMBED_BATCH_SIZE), "document")));
  }
  return vectors;
}

const toDate = (d: string | null) => d; // drizzle `date` columns take YYYY-MM-DD strings

/**
 * Loads one validated program file into the database. Idempotent: the same
 * file with the same embedding model is a no-op; otherwise the program row is
 * upserted by slug and all of its child rows and chunks are replaced in one
 * transaction, so readers never see half-updated data.
 */
export async function ingestProgram(p: ProgramFile, raw: string, opts: { force?: boolean } = {}): Promise<IngestProgramResult> {
  const db = getRagDb();
  const embeddingModel = await getEmbedder().identify();
  const contentHash = createHash("sha256").update(`${CHUNK_FORMAT_VERSION}\n${embeddingModel}\n${raw}`).digest("hex");

  const [existing] = await db.select({ hash: programs.contentHash }).from(programs).where(eq(programs.slug, p.slug));
  if (existing?.hash === contentHash && !opts.force) return { slug: p.slug, status: "unchanged" };

  const drafts = buildChunks(p);
  const vectors = await embedAll(drafts.map((d) => d.content)); // slow part: outside the transaction
  const firstSource = p.sources[0];

  await db.transaction(async (tx) => {
    let facultyId: number | null = null;
    if (p.faculty) {
      const [f] = await tx
        .insert(faculties)
        .values({ slug: p.faculty.slug, university: p.university, name: p.faculty.name, sourceUrl: firstSource?.url ?? null, collectedAt: toDate(firstSource?.collectedAt ?? null), isDemo: p.isDemo })
        .onConflictDoUpdate({ target: faculties.slug, set: { name: p.faculty.name } })
        .returning({ id: faculties.id });
      facultyId = f.id;
    }

    const programValues = {
      slug: p.slug,
      university: p.university,
      code: p.code,
      facultyId,
      degreeLevel: p.degreeLevel,
      name: p.name,
      iscedField: p.iscedField,
      instructionLanguages: p.instructionLanguages,
      durationYears: p.durationYears === null ? null : String(p.durationYears),
      credits: p.credits,
      contentHash,
      sourceUrl: firstSource?.url ?? null,
      collectedAt: toDate(firstSource?.collectedAt ?? null),
      isDemo: p.isDemo,
      updatedAt: new Date(),
    };
    const [prog] = await tx
      .insert(programs)
      .values(programValues)
      .onConflictDoUpdate({ target: programs.slug, set: programValues })
      .returning({ id: programs.id });
    const programId = prog.id;

    // Replace all child rows: simpler and safer than diffing them.
    await tx.delete(admissionRequirements).where(eq(admissionRequirements.programId, programId));
    await tx.delete(courses).where(eq(courses.programId, programId));
    await tx.delete(faq).where(eq(faq.programId, programId));
    await tx.delete(programCareers).where(eq(programCareers.programId, programId));
    await tx.delete(programSkills).where(eq(programSkills.programId, programId));
    await tx.delete(programChunks).where(eq(programChunks.programId, programId));

    if (p.admission.length) {
      await tx.insert(admissionRequirements).values(
        p.admission.map((a) => ({ programId, ...a, collectedAt: toDate(a.collectedAt), isDemo: a.isDemo || p.isDemo }))
      );
    }
    if (p.courses.length) {
      await tx.insert(courses).values(p.courses.map((c) => ({ programId, ...c, collectedAt: toDate(c.collectedAt), isDemo: c.isDemo || p.isDemo })));
    }
    if (p.faq.length) {
      await tx.insert(faq).values(p.faq.map((f) => ({ programId, university: p.university, ...f, collectedAt: toDate(f.collectedAt), isDemo: f.isDemo || p.isDemo })));
    }
    // Careers/skills are shared between programs: upsert by slug, then link.
    for (const item of p.careers) {
      const values = { ...item, collectedAt: toDate(item.collectedAt), isDemo: item.isDemo || p.isDemo };
      const [row] = await tx
        .insert(careers)
        .values(values)
        .onConflictDoUpdate({ target: careers.slug, set: values })
        .returning({ id: careers.id });
      await tx.insert(programCareers).values({ programId, careerId: row.id }).onConflictDoNothing();
    }
    for (const item of p.skills) {
      const values = { ...item, collectedAt: toDate(item.collectedAt), isDemo: item.isDemo || p.isDemo };
      const [row] = await tx
        .insert(skills)
        .values(values)
        .onConflictDoUpdate({ target: skills.slug, set: values })
        .returning({ id: skills.id });
      await tx.insert(programSkills).values({ programId, skillId: row.id }).onConflictDoNothing();
    }

    if (drafts.length) {
      await tx.insert(programChunks).values(
        drafts.map((d, i) => ({
          programId,
          section: d.section,
          language: d.language,
          chunkIndex: d.chunkIndex,
          content: d.content,
          embedding: vectors[i],
          embeddingModel,
          ftsConfig: FULL_TEXT_CONFIG[d.language],
          sourceUrl: p.sources.find((s) => s.language === d.language)?.url ?? firstSource?.url ?? null,
          collectedAt: toDate(p.sources.find((s) => s.language === d.language)?.collectedAt ?? firstSource?.collectedAt ?? null),
          isDemo: p.isDemo,
        }))
      );
    }
  });

  return { slug: p.slug, status: "ingested", chunks: drafts.length };
}

/** Programs in the database whose data file no longer exists. */
export async function findOrphanPrograms(keepSlugs: string[]) {
  const db = getRagDb();
  return db
    .select({ id: programs.id, slug: programs.slug })
    .from(programs)
    .where(keepSlugs.length ? notInArray(programs.slug, keepSlugs) : undefined);
}

export async function deletePrograms(ids: number[]): Promise<void> {
  if (!ids.length) return;
  // Child rows and chunks go with them via ON DELETE CASCADE.
  await getRagDb().delete(programs).where(inArray(programs.id, ids));
}
