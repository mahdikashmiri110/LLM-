import Link from "next/link";

// Public landing page. Static on purpose (no session read), so it prerenders
// instantly; signed-in users go straight to their area via /login → redirect,
// and the proxy sends them to /admin, /teacher or /student as before.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-10 px-6 py-24">
      <div className="flex flex-col gap-4">
        <h1 className="text-4xl font-semibold tracking-tight text-neutral-900">Learning Management System</h1>
        <p className="max-w-xl text-lg leading-8 text-neutral-600">
          Teachers publish projects, students submit their work and get feedback — and future students can find a
          university major that fits their interests, strengths and exam results.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href="/login"
          className="rounded-md bg-blue-600 px-5 py-2.5 text-center text-sm font-medium text-white hover:bg-blue-700"
        >
          Sign in
        </Link>
        <Link
          href="/signup"
          className="rounded-md border border-neutral-300 bg-white px-5 py-2.5 text-center text-sm font-medium text-neutral-800 hover:bg-neutral-50"
        >
          Create a student account
        </Link>
      </div>

      <ul className="grid gap-4 sm:grid-cols-3">
        <li className="rounded-md border border-neutral-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-neutral-900">Find a major</h2>
          <p className="mt-1 text-sm text-neutral-600">
            Program suggestions in Kazakh, Russian or English, with eligibility checks and sources.
          </p>
        </li>
        <li className="rounded-md border border-neutral-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-neutral-900">Projects</h2>
          <p className="mt-1 text-sm text-neutral-600">Browse published projects and submit your work before the deadline.</p>
        </li>
        <li className="rounded-md border border-neutral-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-neutral-900">Feedback</h2>
          <p className="mt-1 text-sm text-neutral-600">See your score and your teacher&apos;s feedback in one place.</p>
        </li>
      </ul>
    </main>
  );
}
