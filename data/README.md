# data/: university program data

The recommender reads **only** what is in `data/programs/`. Nothing about any
university is hard-coded in `src/`. To support another university, add its
program files, and set the `MAJORS_UNIVERSITY_*` values in `.env`.

| Path | What it is |
|---|---|
| `programs/*.json` | One file per study program. This is the source of truth that ingest loads into the database. |
| `program.template.json` | A copy-and-fill example with every field. It isn't loaded, because it sits outside `programs/`. |
| `QUALITY_REPORT.md` | A generated summary of program counts, missing fields and demo records. Re-create it with `npm run majors:report`. |
| `reference/unt-subject-groups.json` | Official reference: UNT profile subjects per *group* of programs (testcenter.kz), with its source. It's used to fill `subjectCombinations` once a program's group is confirmed. |
| `TODO.md` | Facts that couldn't be verified from official sources, to be collected from the admissions office. |
| `sources/kaznu/collect.mjs` | A one-off helper that turned KazNU's public admissions pages into `programs/kaznu-*.json`. It isn't part of the app. |

## Rules for data
1. **Never invent facts.** If something isn't on an official source, leave it `null` or `[]` and add it to `TODO.md`.
2. **Every real record says where it came from.**
   - A program needs `sources` (URL and `collectedAt` date).
   - Admission rules, courses, careers, skills and FAQ entries each need `sourceUrl` and `collectedAt`.
   - The validator rejects real records without them.
3. **Demo data is labeled.** Set `"isDemo": true` on the program or on the individual record. The UI shows such results as demo data, and the quality report lists them.

## File format
The file name must equal `slug` plus `.json`. Text fields that exist in several languages are objects with any of `en`, `ru`, `kk`.

| Field | Type | Meaning |
|---|---|---|
| `slug` | string | Unique id, lowercase with dashes, e.g. `kaznu-6b06104-computer-science` |
| `university` | string | University code, matching `MAJORS_UNIVERSITY_CODE`, e.g. `kaznu` |
| `code` | string or null | Official program code, e.g. `6B06104` |
| `degreeLevel` | `bachelor` / `master` / `doctoral` | |
| `name` | localized | Program name |
| `faculty` | `{ slug, name }` or null | |
| `iscedField` | string or null | ISCED-F 2013 field code (UNESCO), e.g. `0613` |
| `instructionLanguages` | string[] | Languages the program is **taught** in, e.g. `["kk","ru","en"]` |
| `durationYears`, `credits` | number or null | |
| `isDemo` | boolean | `true` means the whole program is made-up demo data |
| `sources` | `[{ url, language?, collectedAt }]` | Pages or documents the texts came from |
| `sections` | `{ overview?, outcomes?, requirements?, curriculum?, careers?, faq? }` | Free text per section, localized. This is what search reads. |
| `admission` | array | Admission rules, see below |
| `courses` | `[{ name, semester?, credits?, sourceUrl, collectedAt, isDemo? }]` | |
| `careers`, `skills` | `[{ slug, name, onetCode?, escoUri?, iscoCode?, sourceUrl, collectedAt, isDemo? }]` | Links to O*NET, ESCO and ISCO where known |
| `faq` | `[{ language, question, answer, sourceUrl, collectedAt, isDemo? }]` | |

### Admission rules
Each rule covers one exam, one year and one track. The model is generic, so any exam fits.

```json
{
  "year": 2026,
  "exam": "UNT",
  "track": "paid",
  "subjectCombinations": [["math", "informatics"], ["math", "physics"]],
  "minTotalScore": 90,
  "minSubjectScores": { "math": 5 },
  "notes": "where exactly this came from / caveats",
  "sourceUrl": "https://…",
  "collectedAt": "2026-11-07"
}
```
- `track` is `grant` (state-funded places), `paid`, or `any`.
- `subjectCombinations` lists the accepted sets of profile subjects. Having **any one** set qualifies. `[]` means not known yet, and the eligibility check then says "unknown" instead of guessing.
- `minTotalScore` set to `null` means unknown, **not** "no minimum".
- Subject codes are lower_snake_case and must match the codes the questionnaire uses (`src/features/majors/subjects.ts`).

## Adding or updating a program
1. Copy `program.template.json` to `programs/<slug>.json` and fill it in. Alternatively, edit an existing file.
2. Run `npm run majors:validate` and fix anything it reports.
3. Run `npm run majors:ingest`, or `npm run majors:ingest -- <slug>` for one program. Unchanged programs are skipped. A changed program has its rows and search chunks replaced.
4. Run `npm run majors:report` to refresh `QUALITY_REPORT.md`.

To remove a program, delete its file and run `npm run majors:ingest -- --prune`. That removes database programs that no longer have a file, after listing them.
