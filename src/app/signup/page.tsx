import { Suspense } from "react";
import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { AuthFrame } from "@/components/auth-frame";
import { signupAction } from "./actions";

async function SignupError({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="alert alert-error">
      {error}
    </p>
  );
}

const inputClass = "input";
const labelClass = "field";

export default function SignupPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <AuthFrame
      title="Create a student account"
      intro="Teachers get their accounts from the administrator."
      aside="Find a major that fits your interests and UNT results, with sources for every suggestion."
    >
      <Suspense fallback={null}>
        <SignupError searchParams={searchParams} />
      </Suspense>

      <form action={signupAction} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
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
        <SubmitButton pendingText="Creating account…" className="btn btn-primary mt-2 py-2.5">
          Create account
        </SubmitButton>
      </form>

      <p className="text-sm text-ink-soft">
        Already have an account?{" "}
        <Link href="/login" className="link">
          Sign in
        </Link>
      </p>
    </AuthFrame>
  );
}
