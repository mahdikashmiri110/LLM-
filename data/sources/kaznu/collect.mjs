// One-off, manually run collector for KazNU's public admissions pages
// (https://welcome.kaznu.kz). NOT part of the app: it only turns the official
// pages into data files in the university-agnostic format (data/programs/),
// which the app reads. Another university gets its own folder like this one —
// or hand-written files — and the app code stays the same.
//
// Politeness: a short fixed list of programs, one request at a time with a
// pause, an honest User-Agent, and raw pages cached in raw/ so re-runs don't
// re-download. The site publishes no robots.txt (the URL redirects in a loop)
// and no terms forbidding access were found on the pages read (2026-11-07).
//
// Privacy: the pages' "Contacts" section names staff with phone numbers and
// e-mails. It is deliberately NOT extracted.
//
// Usage: node data/sources/kaznu/collect.mjs [--refresh]
import { mkdir, readFile, writeFile, access, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const RAW_DIR = join(HERE, "raw");
const OUT_DIR = join(HERE, "..", "..", "programs");
const BASE = "https://welcome.kaznu.kz";
const USER_AGENT = "LMS-student-project/0.1 (educational major-recommender prototype; low volume)";
const DELAY_MS = 2000;
const REFRESH = process.argv.includes("--refresh");

// Site language path -> our language code (the site uses "kz" for Kazakh).
const LANGS = { en: "en", ru: "ru", kz: "kk" };

// Program page IDs on welcome.kaznu.kz, chosen to cover the main fields
// (IT, maths/sciences, health, law, social sciences, economics, media).
const PROGRAM_IDS = [
  1730, 2636, 1728, 2640, 2212, // Computer Science, Software Eng., Information Systems, AI, Data Science
  1681, 1436, 1403, 1448, 1451, // Mathematics, Physics, Chemistry, Biology, Biotechnology
  2443, 1632, // Medicine, Ecology
  1562, 1687, 1683, // Jurisprudence, International Law, International Relations
  1514, 1583, 1447, // Economics, Finance, Management
  1346, 1355, // Journalism, Psychology
  // Added 2026-11-29 to cover more fields. Skipped on purpose: 1700/2025 (same
  // code 6B07111 listed twice) and 1504/2346 (two "Public Health" programs) —
  // ambiguous on the official list, see data/TODO.md.
  1729, 1724, 2536, 2441, 6986, 1709, 1690, // Computer Eng., Info Security, Cryptology, Applied Math, Math & Computer Modelling, Robotics, Industrial Electronics
  1438, 2654, 1454, 1453, 2119, 1449, 1628, // Physics & Astronomy, Nuclear Physics, Genetics, Microbiology, Neuroscience, Biomedicine, Geography
  1535, 2446, 1854, // Pharmacy, Dentistry, Nursing
  1446, 1418, // Electric Power Engineering, Chemical Engineering
  1513, 1692, 6994, 1633, // Accounting & Audit, World Economy, Marketing & Business Analytics, Tourism
  1413, 1398, 1351, 1363, 2053, // History, Philosophy, Sociology, Political Science, Social Work
  1461, 1458, 2539, // Kazakh Philology, Translation (Western Languages), Foreign Philology (Chinese)
  1396, 6987, // Design, Public Relations
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exists = (p) => access(p).then(() => true, () => false);
// Local calendar date (YYYY-MM-DD). toISOString() would give the UTC date,
// which is a day off for part of every day in Kazakhstan (UTC+5).
const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

async function fetchPage(siteLang, id) {
  const file = join(RAW_DIR, `${siteLang}-${id}.html`);
  if (!REFRESH && (await exists(file))) {
    // collectedAt = when the page was actually downloaded, not when we re-parsed it.
    return { html: await readFile(file, "utf8"), cached: true, collectedAt: localDate((await stat(file)).mtime) };
  }
  const url = `${BASE}/${siteLang}/education_programs/bachelor/speciality/${id}`;
  const res = await fetch(url, { headers: { "user-agent": USER_AGENT } });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  const html = await res.text();
  await writeFile(file, html);
  await sleep(DELAY_MS);
  return { html, cached: false, collectedAt: localDate(new Date()) };
}

function decodeEntities(s) {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&laquo;/g, "«")
    .replace(/&raquo;/g, "»")
    .replace(/&ndash;/g, "–")
    .replace(/&mdash;/g, "—")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

// HTML fragment -> plain text, keeping <br>/<p> as line breaks.
function toText(html) {
  return decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n")
      .replace(/<[^>]+>/g, "")
  )
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

function parse(html, id) {
  const h1 = html.match(/<h1>([\s\S]*?)<\/h1>/);
  const code = html.match(/<div><span>[^<]*<\/span>\s*(6B[0-9()A-Z]+)\s*<\/div>/);
  const cards = [...html.matchAll(/<div class="data-card"><span>([\s\S]*?)<\/span><strong>([\s\S]*?)<\/strong><\/div>/g)].map(
    (m) => [toText(m[1]), toText(m[2])]
  );
  // Card order on every page: level, passing score, faculty, ID. Check the ID
  // card so a layout change fails loudly instead of mislabeling data.
  if (cards.length < 4 || cards[3][1] !== String(id)) {
    throw new Error(`page ${id}: unexpected data-card layout ${JSON.stringify(cards)}`);
  }
  const sections = [...html.matchAll(/<section class="section">\s*<h2>([\s\S]*?)<\/h2>\s*<div class="panel">([\s\S]*?)<\/div>\s*<\/section>/g)].map(
    (m) => ({ heading: toText(m[1]), text: toText(m[2]) })
  );
  // First two panel sections are "About the program" and "Graduate model";
  // the contacts section has a different shape (id="contacts") and isn't matched.
  return {
    name: h1 ? toText(h1[1]) : null,
    code: code ? code[1] : null,
    level: cards[0][1],
    passingScoreLabel: cards[1][0],
    passingScore: cards[1][1],
    faculty: cards[2][1],
    about: sections[0]?.text ?? null,
    outcomes: sections[1]?.text ?? null,
  };
}

const slugify = (s) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

async function main() {
  await mkdir(RAW_DIR, { recursive: true });
  await mkdir(OUT_DIR, { recursive: true });
  let downloads = 0;

  for (const id of PROGRAM_IDS) {
    const byLang = {};
    for (const [siteLang, lang] of Object.entries(LANGS)) {
      const { html, cached, collectedAt } = await fetchPage(siteLang, id);
      if (!cached) downloads++;
      byLang[lang] = { ...parse(html, id), collectedAt, url: `${BASE}/${siteLang}/education_programs/bachelor/speciality/${id}` };
    }
    const en = byLang.en;
    if (!en.code || !en.name) throw new Error(`page ${id}: missing code or name`);
    const score = Number(en.passingScore);

    const pick = (field) => Object.fromEntries(Object.entries(byLang).filter(([, v]) => v[field]).map(([l, v]) => [l, v[field]]));

    const program = {
      slug: `kaznu-${slugify(en.code)}-${slugify(en.name)}`,
      university: "kaznu",
      code: en.code,
      degreeLevel: "bachelor",
      name: pick("name"),
      faculty: { slug: `kaznu-${slugify(en.faculty)}`, name: pick("faculty") },
      iscedField: null,
      instructionLanguages: [],
      durationYears: null,
      credits: null,
      isDemo: false,
      sources: Object.entries(byLang).map(([language, v]) => ({ url: v.url, language, collectedAt: v.collectedAt })),
      // Only sections the page actually has: some official pages carry no
      // description at all, and an empty section would claim text that isn't there.
      sections: Object.fromEntries(
        [
          ["overview", pick("about")],
          ["outcomes", pick("outcomes")],
        ].filter(([, text]) => Object.keys(text).length > 0)
      ),
      admission: Number.isFinite(score)
        ? [
            {
              year: 2026,
              exam: "UNT",
              track: "paid",
              subjectCombinations: [],
              minTotalScore: score,
              minSubjectScores: null,
              notes:
                `Page titled "Admissions 2026" shows "${en.passingScoreLabel}: ${en.passingScore}". ` +
                "The page lists a UNT certificate among the admission documents but does not name the exam " +
                "next to the score, and publishes neither the grant score nor the required UNT subjects.",
              sourceUrl: en.url,
              collectedAt: en.collectedAt,
            },
          ]
        : [],
      courses: [],
      careers: [],
      skills: [],
      faq: [],
    };

    const file = join(OUT_DIR, `${program.slug}.json`);
    await writeFile(file, JSON.stringify(program, null, 2) + "\n");
    console.log(`${en.code.padEnd(10)} ${en.name.padEnd(40)} score ${en.passingScore.padStart(3)}  -> ${program.slug}.json`);
  }
  console.log(`\n${PROGRAM_IDS.length} programs written to data/programs/ (${downloads} pages downloaded, rest from cache).`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
