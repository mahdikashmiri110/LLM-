import Link from "next/link";
import { Brand, RidgeLine } from "@/components/brand";

// Public landing page. Static (no session read), so it prerenders instantly.
// The ridge line drawing itself is the page's single automatic animation.
const STEPS = [
  {
    title: "Tell us about yourself",
    body: "Your UNT score, the subjects you took, what you enjoy and where you want to work. Write in Kazakh, Russian or English.",
  },
  {
    title: "We check what's open to you",
    body: "Each program is compared with its published passing score. If a requirement isn't in our data yet, we say so instead of guessing.",
  },
  {
    title: "See why each program fits",
    body: "Every suggestion quotes the university's own program description, with a link to the page it came from.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Brand />
        <Link href="/login" className="btn btn-quiet text-sm">
          Sign in
        </Link>
      </header>

      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-5 pt-12 pb-40 sm:pt-20 sm:pb-52">
          <h1 className="max-w-[16ch] font-display text-[clamp(2.4rem,1.6rem+3.6vw,4.2rem)] leading-[1.05] font-semibold tracking-[-0.02em] text-ink">
            Choose a major that fits you
          </h1>
          <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-ink-soft">
            Answer a few questions about your interests and UNT results. We suggest bachelor&apos;s programs, check
            whether you meet the passing score, and show where every suggestion comes from.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/signup" className="btn btn-primary px-6 py-3 text-base">
              Create a student account
            </Link>
            <Link href="/login" className="btn btn-secondary px-6 py-3 text-base">
              I already have an account
            </Link>
          </div>
        </div>
        <RidgeLine draw className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full sm:h-52" />
      </section>

      <section className="border-t border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[1fr_2fr]">
          <div>
            <h2 className="font-display text-xl font-semibold">How it works</h2>
            <p className="mt-3 max-w-[34ch] text-ink-soft">
              Guidance, not an admission decision. Confirm every requirement with the admissions office.
            </p>
          </div>
          <ol className="grid gap-8 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col gap-2">
                <span className="font-display text-sm font-semibold text-lapis">Step {i + 1}</span>
                <h3 className="font-semibold text-ink">{step.title}</h3>
                <p className="text-sm leading-relaxed text-ink-soft">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 md:grid-cols-2">
        <div>
          <h2 className="font-semibold text-ink">Already studying?</h2>
          <p className="mt-2 max-w-[48ch] text-ink-soft">
            Sign in to browse your teachers&apos; projects, submit your work before the deadline, and read your score
            and feedback.
          </p>
        </div>
        <div>
          <h2 className="font-semibold text-ink">Teaching?</h2>
          <p className="mt-2 max-w-[48ch] text-ink-soft">
            Publish projects with requirements and deadlines, review submissions and give scores. Teacher accounts
            are created by the administrator.
          </p>
        </div>
      </section>

      <footer className="mt-auto border-t border-line">
        <p className="mx-auto max-w-6xl px-5 py-6 text-sm text-muted">
          Program information comes from the universities&apos; public admissions pages. It may be incomplete.
        </p>
      </footer>
    </div>
  );
}
