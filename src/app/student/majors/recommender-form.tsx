"use client";

import { useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
// Types only — the recommender itself runs on the server behind /api/majors/recommend.
import type { Language, ProgramResult, RecommendResult, Source } from "@/features/majors";
import { s, STRINGS } from "./strings";

type ExamInfo = {
  code: string;
  name: Record<Language, string>;
  maxTotalScore: number;
  maxSubjectScore: number;
  subjects: { code: string; name: Record<Language, string> }[];
};

const LANGS: { code: Language; label: string }[] = [
  { code: "kk", label: "Қазақша" },
  { code: "ru", label: "Русский" },
  { code: "en", label: "English" },
];
const LANG_LABEL: Record<string, string> = Object.fromEntries(LANGS.map((l) => [l.code, l.label]));

export function RecommenderForm({ university, exam }: { university: string; exam: ExamInfo }) {
  const [lang, setLang] = useState<Language>("ru");
  const [result, setResult] = useState<RecommendResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  // Bumped on every answer so the results' entrance animation replays.
  const [runId, setRunId] = useState(0);
  const resultsRef = useRef<HTMLDivElement>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const f = new FormData(event.currentTarget);
    const num = (name: string) => {
      const v = String(f.get(name) ?? "").trim();
      return v === "" ? null : Number(v);
    };
    const subjects: Record<string, number | null> = {};
    for (const i of [1, 2]) {
      const code = String(f.get(`subject${i}`) ?? "");
      if (code) subjects[code] = num(`subject${i}Score`);
    }

    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/majors/recommend", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          profile: {
            exam: { name: exam.code, totalScore: num("totalScore"), subjects },
            track: f.get("track"),
            instructionLanguage: f.get("instructionLanguage") || null,
            answerLanguage: lang,
            interests: f.get("interests"),
            strengths: f.get("strengths"),
            goals: f.get("goals"),
          },
          question: f.get("question"),
          consentToLog: f.get("consent") === "on",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const details = Array.isArray(data.issues)
          ? ` (${data.issues.map((i: { path: string; message: string }) => `${i.path}: ${i.message}`).join("; ")})`
          : "";
        setError((data.error ?? s("error", lang)) + details);
        setResult(null);
      } else {
        setResult(data as RecommendResult);
        setRunId((n) => n + 1);
        // On narrow screens the results sit below the long form: bring them into view.
        if (window.matchMedia("(max-width: 1023px)").matches) {
          requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
        }
      }
    } catch {
      setError(s("error", lang));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <h1 className="h1">{s("title", lang)}</h1>
          <p className="mt-2 text-ink-soft">{s("intro", lang, { university })}</p>
        </div>
        <LanguageSwitch lang={lang} onChange={setLang} label={s("language", lang)} />
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <form onSubmit={handleSubmit} lang={lang} className="panel flex flex-col gap-7 p-6">
          <Step n={1} title={s("examSection", lang)}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="field sm:col-span-2">
                {s("totalScore", lang, { exam: exam.name[lang], max: exam.maxTotalScore })}
                <input name="totalScore" type="number" inputMode="numeric" min={0} max={exam.maxTotalScore} className="input sm:max-w-40" />
              </label>
              {[1, 2].map((i) => (
                <div key={i} className="contents">
                  <label className="field">
                    {s("subject", lang, { n: i })}
                    <select name={`subject${i}`} defaultValue="" className="input">
                      <option value="">{s("none", lang)}</option>
                      {exam.subjects.map((sub) => (
                        <option key={sub.code} value={sub.code}>
                          {sub.name[lang]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    {s("subjectScore", lang, { max: exam.maxSubjectScore })}
                    <input name={`subject${i}Score`} type="number" inputMode="numeric" min={0} max={exam.maxSubjectScore} className="input" />
                  </label>
                </div>
              ))}
              <label className="field">
                {s("track", lang)}
                <select name="track" defaultValue="any" className="input">
                  <option value="any">{s("trackAny", lang)}</option>
                  <option value="grant">{s("trackGrant", lang)}</option>
                  <option value="paid">{s("trackPaid", lang)}</option>
                </select>
              </label>
              <label className="field">
                {s("studyLanguage", lang)}
                <select name="instructionLanguage" defaultValue="" className="input">
                  <option value="">{s("anyLanguage", lang)}</option>
                  <option value="kk">Қазақша</option>
                  <option value="ru">Русский</option>
                  <option value="en">English</option>
                </select>
              </label>
            </div>
          </Step>

          <Step n={2} title={s("aboutSection", lang)}>
            {(["interests", "strengths", "goals"] as const).map((name) => (
              <label key={name} className="field">
                {s(name, lang)}
                <textarea name={name} rows={2} maxLength={500} placeholder={s(`${name}Hint`, lang)} className="input resize-y" />
              </label>
            ))}
          </Step>

          <Step n={3} title={s("askSection", lang)}>
            <label className="field">
              {s("question", lang)}
              <textarea name="question" rows={2} maxLength={1000} placeholder={s("questionHint", lang)} className="input resize-y" />
            </label>
            <label className="flex items-start gap-2.5 text-sm text-ink-soft">
              <input type="checkbox" name="consent" className="mt-0.5 size-4 shrink-0 accent-lapis" />
              {s("consent", lang)}
            </label>
            <p className="text-xs text-muted">{s("aiPrivacy", lang)}</p>
          </Step>

          <button type="submit" disabled={pending} className="btn btn-primary py-3 text-base">
            {pending ? s("submitting", lang) : s("submit", lang)}
          </button>
        </form>

        <div ref={resultsRef} className="flex scroll-mt-20 flex-col gap-4 lg:sticky lg:top-20">
          <p className="alert alert-note">{s("disclaimer", lang)}</p>
          {error && (
            <p role="alert" className="alert alert-error fade-in">
              {error}
            </p>
          )}
          {pending ? <ResultsSkeleton /> : result ? <Results key={runId} result={result} lang={lang} /> : <EmptyResults lang={lang} />}
        </div>
      </div>
    </div>
  );
}

// Segmented control: the highlight slides to the chosen language.
function LanguageSwitch({ lang, onChange, label }: { lang: Language; onChange: (l: Language) => void; label: string }) {
  const index = LANGS.findIndex((l) => l.code === lang);
  return (
    <div role="group" aria-label={label} className="relative grid grid-cols-3 rounded-[var(--radius-control)] border border-line bg-surface p-1 text-sm">
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-[0.25rem] bg-lapis transition-transform duration-300 ease-[var(--ease-out-quint)]"
        style={{ transform: `translateX(${index * 100}%)` }}
      />
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={lang === l.code}
          onClick={() => onChange(l.code)}
          className={`relative z-10 px-4 py-1.5 font-medium transition-colors duration-200 ${lang === l.code ? "text-white" : "text-ink-soft hover:text-ink"}`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

// The questionnaire really is a sequence, so its steps are numbered.
function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 flex items-center gap-3 font-semibold text-ink">
        <span className="grid size-7 place-items-center rounded-full bg-lapis-tint font-display text-xs text-lapis">{n}</span>
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

function EmptyResults({ lang }: { lang: Language }) {
  return (
    <div className="flex min-h-48 flex-col items-start justify-center gap-3 rounded-[var(--radius-panel)] border border-dashed border-line-strong px-6 py-8 text-ink-soft">
      <svg viewBox="0 0 32 20" aria-hidden="true" className="h-6 w-10 text-line-strong">
        <path d="M1 18 L9 7 L13 12 L19 3 L25 11 L28 8 L31 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <p className="max-w-[40ch] text-sm">{s("emptyResults", lang)}</p>
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="panel animate-pulse">
          <div className="h-4 w-1/2 rounded bg-snow" />
          <div className="mt-3 h-3 w-full rounded bg-snow" />
          <div className="mt-2 h-3 w-4/5 rounded bg-snow" />
        </div>
      ))}
    </div>
  );
}

const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

function Results({ result, lang }: { result: RecommendResult; lang: Language }) {
  const [best, ...others] = result.recommendations;
  const names = new Map([...result.recommendations, ...result.whyNot].map((p) => [p.slug, p.name]));
  let i = 0; // order of appearance for the staggered entrance

  return (
    <section aria-live="polite" lang={result.language} className="flex flex-col gap-4">
      {result.notices.map((n) => (
        <p key={n} className="alert alert-info rise-in" style={stagger(i++)}>
          {n}
        </p>
      ))}

      {best && (
        <>
          <ProgramCard program={best} lang={lang} featured style={stagger(i++)} />
          <p className="-mt-1 text-xs text-muted">{s(result.explainedBy === "llm" ? "llmNote" : "quotedNote", lang)}</p>
        </>
      )}

      {result.answer && (
        <div className="panel rise-in border-lapis/25 bg-lapis-tint" style={stagger(i++)}>
          <h2 className="text-sm text-lapis-deep">{s("answer", lang)}</h2>
          <p className="mt-1.5 text-sm text-ink">
            <WithCitations text={result.answer} />
          </p>
        </div>
      )}

      {others.length > 0 && (
        <>
          <h2 className="mt-2 text-sm text-ink-soft">{s("otherMatches", lang)}</h2>
          {others.map((p) => (
            <ProgramCard key={p.slug} program={p} lang={lang} style={stagger(i++)} />
          ))}
        </>
      )}

      {result.whyNot.length > 0 && (
        <>
          <h2 className="mt-2 text-sm text-ink-soft">{s("whyNot", lang)}</h2>
          {result.whyNot.map((p) => (
            <ProgramCard key={p.slug} program={p} lang={lang} style={stagger(i++)} />
          ))}
        </>
      )}

      {result.sources.length > 0 && <SourceList sources={result.sources} names={names} lang={lang} />}
    </section>
  );
}

const STATUS_PILL = { eligible: "pill-good", unknown: "pill-check", ineligible: "pill-bad" } as const;

function ProgramCard({
  program: p,
  lang,
  featured = false,
  style,
}: {
  program: ProgramResult;
  lang: Language;
  featured?: boolean;
  style?: CSSProperties;
}) {
  return (
    <article
      className={`panel rise-in ${featured ? "border-lapis/40 p-6 shadow-[0_14px_36px_-22px_rgb(43_89_195/0.55)]" : ""}`}
      style={style}
    >
      {featured && <p className="mb-2 text-sm font-semibold text-lapis">{s("bestMatch", lang)}</p>}
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className={featured ? "font-display text-xl font-semibold text-ink" : "text-base font-semibold text-ink"}>{p.name}</h3>
        {p.code && <span className="text-xs text-muted tabular-nums">{p.code}</span>}
      </div>
      {p.faculty && <p className="mt-0.5 text-sm text-muted">{p.faculty}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <span className={`pill ${STATUS_PILL[p.eligibility.status]}`}>{s(p.eligibility.status, lang)}</span>
        {p.strength === "weaker" && <span className="pill pill-neutral">{s("weaker", lang)}</span>}
        {p.isDemo && <span className="pill pill-info">{s("demo", lang)}</span>}
      </div>
      <p className={`mt-3 text-ink ${featured ? "text-[0.95rem] leading-relaxed" : "text-sm"}`}>
        <WithCitations text={p.reason} />
      </p>
      {p.eligibility.reasons.length > 0 && (
        <details className="expand group mt-3 text-sm">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 font-medium text-ink-soft hover:text-ink">
            <Chevron />
            {s("whatWeChecked", lang)}
          </summary>
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-6 text-ink-soft">
            {p.eligibility.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 shrink-0 transition-transform duration-200 group-open:rotate-90">
      <path d="M6 3.5 L10.5 8 L6 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Turns "[3]" in text into a link to source 3 in the list below.
function WithCitations({ text }: { text: string }) {
  const parts: ReactNode[] = text.split(/(\[\d+\])/g).map((part, i) => {
    const m = part.match(/^\[(\d+)\]$/);
    return m ? (
      <a key={i} href={`#source-${m[1]}`} className="link" aria-label={`source ${m[1]}`}>
        <sup>[{m[1]}]</sup>
      </a>
    ) : (
      part
    );
  });
  return <>{parts}</>;
}

function sectionLabel(section: string, lang: Language): string {
  const key = `sec_${section}`;
  return key in STRINGS ? s(key as keyof typeof STRINGS, lang) : section;
}

function SourceList({ sources, names, lang }: { sources: Source[]; names: Map<string, string>; lang: Language }) {
  return (
    <section className="mt-2">
      <h2 className="text-sm text-ink-soft">{s("sources", lang)}</h2>
      <ol className="mt-2 flex flex-col divide-y divide-line rounded-[var(--radius-panel)] border border-line bg-surface">
        {sources.map((src) => (
          <li key={src.n} id={`source-${src.n}`} className="scroll-mt-24 px-4 py-3 text-sm transition-colors target:bg-lapis-tint">
            <details className="expand group">
              <summary className="flex cursor-pointer list-none items-start gap-3">
                <span className="mt-0.5 w-4 font-display text-xs font-semibold text-lapis tabular-nums">{src.n}</span>
                <span className="flex-1">
                  <span className="font-medium text-ink">{names.get(src.programSlug) ?? src.programSlug}</span>
                  <span className="block text-xs text-muted">
                    {sectionLabel(src.section, lang)}, {LANG_LABEL[src.language] ?? src.language}
                    {src.isDemo && <span className="pill pill-info ml-2">{s("demo", lang)}</span>}
                  </span>
                </span>
                <Chevron />
              </summary>
              <div className="pt-2 pl-7">
                <p lang={src.language} className="whitespace-pre-wrap text-ink-soft">
                  {src.text}
                </p>
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                  {src.sourceUrl && (
                    <a href={src.sourceUrl} target="_blank" rel="noreferrer" className="link">
                      {s("openSource", lang)}
                    </a>
                  )}
                  {src.collectedAt && (
                    <span>
                      {s("collected", lang)} {src.collectedAt}
                    </span>
                  )}
                </p>
              </div>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}
