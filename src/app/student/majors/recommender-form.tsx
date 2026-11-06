"use client";

import { useState, type FormEvent, type ReactNode } from "react";
// Types only — the recommender itself runs on the server behind /api/majors/recommend.
import type { Language, ProgramResult, RecommendResult, Source } from "@/features/majors";
import { s } from "./strings";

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

const input = "rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900";
const label = "flex flex-col gap-1 text-sm text-neutral-700";

export function RecommenderForm({ university, exam }: { university: string; exam: ExamInfo }) {
  const [lang, setLang] = useState<Language>("ru");
  const [result, setResult] = useState<RecommendResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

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
        const details = Array.isArray(data.issues) ? ` (${data.issues.map((i: { path: string; message: string }) => `${i.path}: ${i.message}`).join("; ")})` : "";
        setError((data.error ?? s("error", lang)) + details);
        setResult(null);
      } else {
        setResult(data as RecommendResult);
      }
    } catch {
      setError(s("error", lang));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold text-neutral-900">{s("title", lang)}</h1>
          <p className="mt-1 text-sm text-neutral-600">{s("intro", lang, { university })}</p>
        </div>
        <div role="group" aria-label={s("language", lang)} className="flex overflow-hidden rounded-md border border-neutral-300 text-sm">
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              lang={l.code}
              aria-pressed={lang === l.code}
              onClick={() => setLang(l.code)}
              className={`px-3 py-1.5 ${lang === l.code ? "bg-blue-600 text-white" : "bg-white text-neutral-700 hover:bg-neutral-100"}`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <Disclaimer lang={lang} />

      <form onSubmit={handleSubmit} lang={lang} className="flex flex-col gap-5 rounded-md border border-neutral-200 bg-white p-5">
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-sm font-medium text-neutral-900">{s("examSection", lang)}</legend>
          <div className="flex flex-wrap gap-3">
            <label className={label}>
              {s("totalScore", lang, { exam: exam.name[lang], max: exam.maxTotalScore })}
              <input name="totalScore" type="number" min={0} max={exam.maxTotalScore} className={`${input} w-40`} />
            </label>
            <label className={label}>
              {s("track", lang)}
              <select name="track" defaultValue="any" className={input}>
                <option value="any">{s("trackAny", lang)}</option>
                <option value="grant">{s("trackGrant", lang)}</option>
                <option value="paid">{s("trackPaid", lang)}</option>
              </select>
            </label>
            <label className={label}>
              {s("studyLanguage", lang)}
              <select name="instructionLanguage" defaultValue="" className={input}>
                <option value="">{s("anyLanguage", lang)}</option>
                <option value="kk">Қазақша</option>
                <option value="ru">Русский</option>
                <option value="en">English</option>
              </select>
            </label>
          </div>
          {[1, 2].map((i) => (
            <div key={i} className="flex flex-wrap gap-3">
              <label className={label}>
                {s("subject", lang, { n: i })}
                <select name={`subject${i}`} defaultValue="" className={`${input} w-56`}>
                  <option value="">{s("none", lang)}</option>
                  {exam.subjects.map((sub) => (
                    <option key={sub.code} value={sub.code}>
                      {sub.name[lang]}
                    </option>
                  ))}
                </select>
              </label>
              <label className={label}>
                {s("subjectScore", lang, { max: exam.maxSubjectScore })}
                <input name={`subject${i}Score`} type="number" min={0} max={exam.maxSubjectScore} className={`${input} w-32`} />
              </label>
            </div>
          ))}
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-sm font-medium text-neutral-900">{s("aboutSection", lang)}</legend>
          {(["interests", "strengths", "goals"] as const).map((name) => (
            <label key={name} className={label}>
              {s(name, lang)}
              <textarea name={name} rows={2} maxLength={500} placeholder={s(`${name}Hint`, lang)} className={input} />
            </label>
          ))}
          <label className={label}>
            {s("question", lang)}
            <textarea name="question" rows={2} maxLength={1000} placeholder={s("questionHint", lang)} className={input} />
          </label>
          <label className="flex items-start gap-2 text-sm text-neutral-600">
            <input type="checkbox" name="consent" className="mt-1" />
            {s("consent", lang)}
          </label>
          <p className="text-xs text-neutral-500">{s("aiPrivacy", lang)}</p>
        </fieldset>

        <button
          type="submit"
          disabled={pending}
          className="self-start rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {pending ? s("submitting", lang) : s("submit", lang)}
        </button>
      </form>

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {result && <Results result={result} lang={lang} />}
    </div>
  );
}

function Disclaimer({ lang }: { lang: Language }) {
  return <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{s("disclaimer", lang)}</p>;
}

function Results({ result, lang }: { result: RecommendResult; lang: Language }) {
  return (
    <section aria-live="polite" lang={result.language} className="flex flex-col gap-4">
      {result.notices.map((n) => (
        <p key={n} className="rounded-md bg-neutral-100 px-3 py-2 text-sm text-neutral-700">
          {n}
        </p>
      ))}

      {result.recommendations.length > 0 && (
        <>
          <h2 className="text-lg font-semibold text-neutral-900">{s("results", lang)}</h2>
          <p className="text-xs text-neutral-500">{s(result.explainedBy === "llm" ? "llmNote" : "quotedNote", lang)}</p>
          {result.recommendations.map((p, i) => (
            <ProgramCard key={p.slug} program={p} rank={i + 1} lang={lang} />
          ))}
        </>
      )}

      {result.answer && (
        <div className="rounded-md border border-blue-200 bg-blue-50 p-4">
          <h2 className="text-sm font-medium text-blue-900">{s("answer", lang)}</h2>
          <p className="mt-1 text-sm text-neutral-900">
            <WithCitations text={result.answer} />
          </p>
        </div>
      )}

      {result.whyNot.length > 0 && (
        <>
          <h2 className="text-lg font-semibold text-neutral-900">{s("whyNot", lang)}</h2>
          {result.whyNot.map((p) => (
            <ProgramCard key={p.slug} program={p} lang={lang} />
          ))}
        </>
      )}

      {result.sources.length > 0 && <SourceList sources={result.sources} lang={lang} />}
      {(result.recommendations.length > 0 || result.whyNot.length > 0) && <Disclaimer lang={lang} />}
    </section>
  );
}

const STATUS_STYLE = {
  eligible: "bg-green-100 text-green-800",
  unknown: "bg-amber-100 text-amber-800",
  ineligible: "bg-red-100 text-red-800",
} as const;

function ProgramCard({ program: p, rank, lang }: { program: ProgramResult; rank?: number; lang: Language }) {
  return (
    <article className="rounded-md border border-neutral-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-semibold text-neutral-900">
          {rank ? `${rank}. ` : ""}
          {p.name}
        </h3>
        {p.code && <span className="text-xs text-neutral-500">{p.code}</span>}
        <span className={`rounded px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[p.eligibility.status]}`}>{s(p.eligibility.status, lang)}</span>
        {p.isDemo && <span className="rounded bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-800">{s("demo", lang)}</span>}
        {rank && p.strength === "weaker" && (
          <span className="rounded bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600">{s("weaker", lang)}</span>
        )}
      </div>
      {p.faculty && (
        <p className="text-xs text-neutral-500">
          {s("faculty", lang)}: {p.faculty}
        </p>
      )}
      <p className="mt-2 text-sm text-neutral-800">
        <WithCitations text={p.reason} />
      </p>
      {p.eligibility.reasons.length > 0 && (
        <ul className="mt-2 list-disc pl-5 text-xs text-neutral-600">
          {p.eligibility.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}
    </article>
  );
}

// Turns "[3]" in text into a link to source 3 in the list below.
function WithCitations({ text }: { text: string }) {
  const parts: ReactNode[] = text.split(/(\[\d+\])/g).map((part, i) => {
    const m = part.match(/^\[(\d+)\]$/);
    return m ? (
      <a key={i} href={`#source-${m[1]}`} className="text-blue-600 hover:underline">
        <sup>[{m[1]}]</sup>
      </a>
    ) : (
      part
    );
  });
  return <>{parts}</>;
}

function SourceList({ sources, lang }: { sources: Source[]; lang: Language }) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-neutral-900">{s("sources", lang)}</h2>
      <ol className="mt-2 flex flex-col gap-2">
        {sources.map((src) => (
          <li key={src.n} id={`source-${src.n}`} className="rounded-md border border-neutral-200 bg-white p-3 text-sm">
            <details>
              <summary className="cursor-pointer text-neutral-800">
                <span className="font-medium">[{src.n}]</span> {src.programSlug} · {src.section} · {src.language}
                {src.isDemo && <span className="ml-2 rounded bg-purple-100 px-1.5 text-xs text-purple-800">{s("demo", lang)}</span>}
              </summary>
              <p lang={src.language} className="mt-2 whitespace-pre-wrap text-neutral-700">
                {src.text}
              </p>
            </details>
            <p className="mt-1 text-xs text-neutral-500">
              {src.sourceUrl ? (
                <a href={src.sourceUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                  {src.sourceUrl}
                </a>
              ) : (
                "—"
              )}
              {src.collectedAt && ` · ${s("collected", lang)} ${src.collectedAt}`}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
