import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/features/auth/guard";
import { logoutAction } from "@/app/login/actions";
import { SubmitButton } from "@/components/submit-button";

// Same reasoning as the admin/teacher layouts: entirely personalized, auth-gated
// area with no prerendering benefit — opt out of Cache Components' static-shell
// validation instead of threading Suspense through every page.
export const instant = false;

export default async function StudentLayout({ children }: { children: ReactNode }) {
  try {
    await requireRole("student");
  } catch {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-6 py-3">
        <nav className="flex gap-4 text-sm font-medium text-neutral-700">
          <Link href="/student">Browse Projects</Link>
          <Link href="/student/submissions">My Results</Link>
          <Link href="/student/majors">Find a Major</Link>
        </nav>
        <form action={logoutAction}>
          <SubmitButton pendingText="Signing out…" className="text-sm text-neutral-500 hover:text-neutral-900 disabled:opacity-50">
            Sign out
          </SubmitButton>
        </form>
      </header>
      <main className="mx-auto max-w-4xl px-6 py-8">{children}</main>
    </div>
  );
}
