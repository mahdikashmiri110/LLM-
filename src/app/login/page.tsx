import { Suspense } from "react";
import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { AuthFrame } from "@/components/auth-frame";
import { loginAction } from "./actions";

const ERROR_MESSAGES: Record<string, string> = {
  "invalid-credentials": "Incorrect email or password.",
};

async function LoginError({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  if (!error) return null;
  const message = ERROR_MESSAGES[error] ?? error;

  return (
    <p role="alert" className="alert alert-error">
      {message}
    </p>
  );
}

async function LoginSuccess({ searchParams }: { searchParams: Promise<{ success?: string }> }) {
  const { success } = await searchParams;
  if (success !== "registered") return null;
  return (
    <p role="status" className="alert alert-success">
      Account created. Sign in with your email and password.
    </p>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  return (
    <AuthFrame title="Sign in" aside="Projects, submissions and feedback, and a guide to choosing your major.">
      <Suspense fallback={null}>
        <LoginSuccess searchParams={searchParams} />
        <LoginError searchParams={searchParams} />
      </Suspense>

      <form action={loginAction} className="flex flex-col gap-4">
        <label className="field">
          Email
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            className="input"
          />
        </label>
        <label className="field">
          Password
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
            className="input"
          />
        </label>
        <SubmitButton pendingText="Signing in…" className="btn btn-primary mt-2 py-2.5">
          Sign in
        </SubmitButton>
      </form>

      <p className="text-sm text-ink-soft">
        New student?{" "}
        <Link href="/signup" className="link">
          Create an account
        </Link>
      </p>
    </AuthFrame>
  );
}
