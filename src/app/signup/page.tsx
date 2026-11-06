import { Suspense } from "react";
import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { signupAction } from "./actions";

async function SignupError({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
      {error}
    </p>
  );
}

const inputClass = "rounded-md border border-neutral-300 px-3 py-2 text-neutral-900";
const labelClass = "flex flex-col gap-1 text-sm text-neutral-700";

export default function SignupPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Create a student account</h1>
        <p className="mt-1 text-sm text-neutral-500">Teachers get their accounts from the administrator.</p>
      </div>

      <Suspense fallback={null}>
        <SignupError searchParams={searchParams} />
      </Suspense>

      <form action={signupAction} className="flex flex-col gap-4">
        <div className="flex gap-3">
          <label className={labelClass}>
            First name
            <input name="name" required autoComplete="given-name" className={inputClass} />
          </label>
          <label className={labelClass}>
            Last name
            <input name="lastName" required autoComplete="family-name" className={inputClass} />
          </label>
        </div>
        <label className={labelClass}>
          Email
          <input type="email" name="email" required autoComplete="email" className={inputClass} />
        </label>
        <label className={labelClass}>
          Password (at least 8 characters)
          <input type="password" name="password" required minLength={8} autoComplete="new-password" className={inputClass} />
        </label>
        <label className={labelClass}>
          Confirm password
          <input type="password" name="confirmPassword" required minLength={8} autoComplete="new-password" className={inputClass} />
        </label>
        <SubmitButton
          pendingText="Creating account…"
          className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Create account
        </SubmitButton>
      </form>

      <p className="text-sm text-neutral-600">
        Already have an account?{" "}
        <Link href="/login" className="text-blue-600 hover:underline">
          Sign in
        </Link>
      </p>
    </main>
  );
}
