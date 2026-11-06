# Data still to collect (KazNU)

These facts are **not published** on the pages read on 2026-11-07, so the fields are empty. Nothing below was guessed. Per-program gaps are listed in `QUALITY_REPORT.md`, which `npm run majors:report` regenerates.

Each program page (`welcome.kaznu.kz/{en,ru,kz}/education_programs/bachelor/speciality/{id}`) gives:
- the name, code, faculty and level
- the "Passing score (paid education)"
- the "About the program" text
- the "Graduate model" outcomes
- a list of admission documents

## Highest priority (eligibility depends on these)
1. **UNT profile subject combinations for each program.** This is the most important gap: without it, the eligibility check can only compare total scores and reports the subject check as "unknown". Kazakhstan sets these nationally per group of educational programs. Get the current official list from the admissions office, or from the Ministry of Science and Higher Education's order on profile subjects (the official legal text is on adilet.zan.kz). Put them in `admission[].subjectCombinations`, using the subject codes from `src/features/majors/subjects.ts`.
2. **Grant (state-funded) passing scores and thresholds, by year.** Only the paid score is shown. Add a separate `admission` rule with `"track": "grant"`.
3. **Confirm what the published "Passing score (paid education)" means.** The pages are titled "Admissions 2026", but they don't say whether the number is a UNT total (out of 140) or for which year. The data currently records it as `UNT`, `paid`, `2026`, with this caveat in `notes`. If it's wrong, fix all 20 files.

4a. **Check the UNT subject vocabulary** in `src/features/majors/subjects.ts` against the official list on testcenter.kz. The codes and names there are a working vocabulary for the questionnaire, not a verified official list. In particular, check whether language and literature count as one profile subject or two.

## Also missing for every program
4. Language(s) of instruction (`instructionLanguages`). The admissions page only says, in general, that teaching is in Kazakh and Russian, and that many programs are also taught in English.
5. Duration and credits. The general admissions page says "BSc / BA (bachelor) – 4 academic years", but that's not stated per program, and Medicine is likely different, so it's left empty everywhere.
6. Course list (curriculum) for each program.
7. Careers and skills. The pages have no employment section. Options:
   - take them from the official program passports (educational program descriptions), or
   - map each program to ESCO or O*NET occupations, and record that mapping source in `sourceUrl`.
8. ISCED-F 2013 field codes (`iscedField`).
9. Tuition fees (not shown on the pages read).

## Coverage
10. Only **20 of 146** bachelor's programs are in `data/programs/`. Add more by extending `PROGRAM_IDS` in `sources/kaznu/collect.mjs`, or by writing files by hand.
11. The official list has two entries with the same code (6B07111 "Space Engineering and Technologies", IDs 1700 and 2025), and two Biology and two Public Health programs with different codes. Ask which entries are current before adding them.

## Site notes
- `welcome.kaznu.kz/robots.txt` redirects in a loop, so the site publishes no crawling rules. `www.kaznu.kz` had an expired TLS certificate on 2026-11-07.
- No terms of use about copying were found. The descriptions are copied verbatim with their source URL, for a non-commercial study project. Ask the university before any public or commercial use.
- Staff contact details on the pages were deliberately **not** collected.
