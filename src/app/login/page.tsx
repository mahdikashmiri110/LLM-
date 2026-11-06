import { Suspense } from "react";
import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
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
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
      {message}
    </p>
  );
}

async function LoginSuccess({ searchParams }: { searchParams: Promise<{ success?: string }> }) {
  const { success } = await searchParams;
  if (success !== "registered") return null;
  return (
    <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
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
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4">
      <h1 className="text-2xl font-semibold text-neutral-900">Sign in</h1>

      <Suspense fallback={null}>
        <LoginSuccess searchParams={searchParams} />
        <LoginError searchParams={searchParams} />
      </Suspense>

      <form action={loginAction} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Email
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Password
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
            className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
          />
        </label>
        <SubmitButton
          pendingText="Signing in…"
          className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Sign in
        </SubmitButton>
      </form>

      <p className="text-sm text-neutral-600">
        New student?{" "}
        <Link href="/signup" className="text-blue-600 hover:underline">
          Create an account
        </Link>
      </p>
    </main>
  );
}
