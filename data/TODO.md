# Data still to collect (KazNU)

These facts are **not published** on the pages read on 2026-11-07, so the fields are empty. Nothing below was guessed. Per-program gaps are listed in `QUALITY_REPORT.md`, which `npm run majors:report` regenerates.

Each program page (`welcome.kaznu.kz/{en,ru,kz}/education_programs/bachelor/speciality/{id}`) gives:
- the name, code, faculty and level
- the "Passing score (paid education)"
- the "About the program" text
- the "Graduate model" outcomes
- a list of admission documents

## Highest priority (eligibility depends on these)
1. **UNT profile subjects for each program.** This is the most important gap: without it, eligibility can only compare total scores, and reports the subject check as "unknown".
   - **Already collected from the official source:** the subject pair for each *group* of programs (ГОП), from the National Testing Center's list. It's saved in `reference/unt-subject-groups.json` with its source (testcenter.kz, collected 2026-11-08).
   - **Still missing: which group each KazNU program belongs to.** No KazNU or Ministry page read so far states this. The "likely group" column below is matched by program name, and for the IT programs it's also what aggregator sites such as univision.kz show. It is **not verified**, so it is *not* in `programs/` and eligibility doesn't use it.
   - **To do:** ask the admissions office to confirm each row, or check the Ministry register of educational programs (epvo.kz). Then copy the subject codes into that program's `admission[].subjectCombinations`, add the confirming source, and run `npm run majors:ingest`. Note that group B042 (Journalism) uses **two creative exams** at the university instead of profile subjects.

| Program | Code | Likely group (to confirm) | That group's official UNT subjects |
|---|---|---|---|
| International Relations | 6B03104 | B140 | Всемирная история + Иностранный язык |
| Psychology | 6B03107 | B041 | Биология + География |
| Journalism | 6B03201 | B042 | Творческий экзамен + Творческий экзамен |
| Management | 6B04102 | B044 | Математика + География |
| Economics | 6B04103 | B046 | Математика + География |
| Finance | 6B04106 | B046 | Математика + География |
| International Law | 6B04201 | B049 or B140? | depends on the group |
| Jurisprudence | 6B04205 | B049 | Всемирная история + Основы права |
| Biology | 6B05102 | B050 | Биология + Химия |
| Biotechnology | 6B05103 | B050? | depends on the group |
| Ecology | 6B05202 | B051 | Биология + География |
| Chemistry | 6B05301 | B053 | Химия + Биология |
| Physics | 6B05304 | B054 | Физика + Математика |
| Mathematics | 6B05402 | B055 | Математика + Физика |
| Information Systems | 6B06102 | B057 | Математика + Информатика |
| Computer Science | 6B06104 | B057 | Математика + Информатика |
| Data Science | 6B06107 | B057 | Математика + Информатика |
| Artificial Intelligence | 6B06109 | B057 | Математика + Информатика |
| Software Engineering | 6B06110 | B057 | Математика + Информатика |
| Medicine | 6B10114 | BM086 | Биология + Химия |

2. **Grant (state-funded) passing scores and thresholds, by year.** Only the paid score is shown. Add a separate `admission` rule with `"track": "grant"`.
3. **Confirm what the published "Passing score (paid education)" means.** The pages are titled "Admissions 2026", but they don't say whether the number is a UNT total (out of 140) or for which year. The data currently records it as `UNT`, `paid`, `2026`, with this caveat in `notes`. If it's wrong, fix all 20 files.

4a. ~~Check the UNT subject vocabulary~~ **Done 2026-11-08:** `src/features/majors/subjects.ts` matches the official profile-subject list on testcenter.kz (page_id=15074).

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
10. Only **53 of 146** bachelor's programs are in `data/programs/` (33 added 2026-11-29). Add more by extending `PROGRAM_IDS` in `sources/kaznu/collect.mjs`, or by writing files by hand.
11. The official list has two entries with the same code (6B07111 "Space Engineering and Technologies", IDs 1700 and 2025), and two Biology and two Public Health programs with different codes. Ask which entries are current before adding them.

12. **Foreign Philology (Chinese language), 6B02314:** the official page has no "About the program" or "Graduate model" text in any language (only contacts and the document list, checked 2026-11-29). The program is stored with its name, code, faculty and score, but it can't be matched on interests until a description is added.

## Site notes
- `welcome.kaznu.kz/robots.txt` redirects in a loop, so the site publishes no crawling rules. `www.kaznu.kz` had an expired TLS certificate on 2026-11-07.
- No terms of use about copying were found. The descriptions are copied verbatim with their source URL, for a non-commercial study project. Ask the university before any public or commercial use.
- Staff contact details on the pages were deliberately **not** collected.
