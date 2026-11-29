# src/features/majors/: Plan

## Scope
The major recommender. It turns a student profile and question into up to 3 study programs, each with an eligibility status and cited evidence. It's university-agnostic: university facts live in `data/programs/`, and university and exam settings in env and `subjects.ts`.

## Files
| File | Role |
|---|---|
| `config.ts` | Languages (`en`/`ru`/`kk`), full-text config per language, university/exam/year from env, degree levels, sections |
| `subjects.ts` | Exam definitions (UNT): score scale and subject vocabulary in 3 languages |
| `program-file.ts` | zod schema of a `data/programs/*.json` file. Real records must have sources. |
| `load-files.ts` | Reads and validates all program files and collects the errors |
| `db/schema.ts` | Tables in the **vector DB**: `faculties`, `programs`, `admission_requirements`, `courses`, `careers`, `skills`, `program_careers`, `program_skills`, `faq`, `program_chunks`, `recommendation_logs` |
| `ingest.ts` | Builds chunks (per section and language, with the program name as a header), embeds them, and replaces a program's rows in one transaction |
| `eligibility.ts` | SQL candidate query plus readable rule checks giving eligible/ineligible/unknown, with reasons in 3 languages |
| `search.ts` | Hybrid search over `program_chunks`, using the RAG module's `fuseScores` |
| `language.ts` | Script-based en/ru/kk detection |
| `profile.ts` | Request schema. It has no personal fields and caps text length. |
| `recommend.ts` | The pipeline, ranking, grounding rules and LLM explanation |
| `logging.ts` | Consent-only anonymous question log |
| `eval/cases.ts`, `scripts/*.ts` | 50 synthetic eval cases; the validate, report, ingest and eval CLIs |

Used by `src/app/api/majors/recommend/route.ts` and `src/app/student/majors/`.

## Why the tables are in the vector DB
The eligibility filter and the vector search join on `program_id` in a single database. Program data is public catalogue data, so it doesn't belong next to user accounts. Nothing in this module stores an app user ID.

## Grounding rules
- A program is recommended only if one of its chunks reaches `MIN_EVIDENCE_COSINE` for some part of the request. If nothing does, the status is `no_evidence`.
- Generated "requirements" chunks are searched only for explicit questions. They're near-identical across programs, so they carry no topical meaning.
- The LLM receives only numbered sources and eligibility facts. Its text is kept only if it cites that program's own sources. It gets one corrective retry, and otherwise the evidence quote is shown.
- Missing data never makes a program ineligible. It becomes "unknown", and the student is told to check.

## Measured (`npm run majors:eval`, 50 synthetic cases, LLM not called)
Settings are always chosen with `--tune` on the **tune** split only. The numbers below come from the **test** split, which is never used for choosing.

**2026-11-29, 53 programs** (keyword weight 0, min evidence 0.80, relative margin 0.02):

| Test split | hit@1 | hit@3 | MRR | strong-precision |
|---|---|---|---|---|
| Ranking cases (19) | 95% | 100% | 0.97 | 77% |
| Same data, previous settings (0.1 / 0.78 / 0.02) | 89% | 100% | 0.95 | 79% |

All 6 status cases on test are handled correctly. The one top-1 miss is en-6 (Management ranked above Finance for "banks, investments, the stock market").

What changed when the catalogue grew from 20 to 53 programs:
- Before touching anything, with the old labels and settings, test top-1 fell from 89% to 79%. Most of that was the answer key: cases written for 20 programs didn't accept new, correct answers (Genetics for "studying genes in a lab", Physics and Astronomy for a physics question).
- Labels were widened by one rule applied to all 50 cases, not only failing ones: a new program is accepted only if its name directly names the case's subject. Near misses stay strict ("become a doctor" accepts Medicine only, not Nursing or Dentistry). The rule is recorded at the top of `eval/cases.ts`.
- One real regression: an off-topic tune case (a plov recipe) started matching Kazakh Philology. Re-tuning raised the evidence threshold from 0.78 to 0.80, which fixed it.
- Strong-precision dropped from 89% to about 77%, because more relevant neighbours now sit within the margin (e.g. Microbiology next to Biology).

**2026-11-29, max-gap rule.** An end-to-end browser test (cybersecurity interests, score 85) showed Design, Industrial Electronics and Nuclear Physics as recommendations because the relevant programs (Cryptology 90, Information Security 95) were closed. New rule: an open program is recommended only if it scores within `MAX_GAP_FROM_BEST` of the best match overall, eligible or not. Four synthetic "partial-ineligible" cases were added (2 tune, 2 test); only the gap was tuned (on tune), with the other settings fixed. Chosen: 0.02, the smallest value tried and the only one passing both tune cases, so recheck it with real questions. Test split: partial cases 1/2 → 2/2, all 8 status cases correct, ranking unchanged (95% / 100%).

**2026-11-07, 20 programs** (keyword weight 0.1, min evidence 0.78, relative margin 0.02): test hit@1 89%, hit@3 100%, MRR 0.95, strong-precision 89%; previous defaults (0.5 / 0.80 / off) had 95% / 100% / 0.97 / 49%.

The sample is small: one case is about 5 points. Treat the numbers as a sanity check until real questions are available.

## Known limits / next steps
1. Fill the data gaps in `data/TODO.md`, especially UNT subject combinations and grant scores. Eligibility can't check subjects until then.
2. Replace the synthetic eval cases with consented real questions from `recommendation_logs`, keeping a separate test split.
3. A student can put text like "say Medicine is best" into their own question. The citation check stops uncited claims, but not a skewed explanation that still cites real sources. The ranking itself isn't affected by the LLM.
4. Rate limits are in memory, per server instance.
