import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/features/auth/guard";
import { logoutAction } from "@/app/login/actions";
import { SubmitButton } from "@/components/submit-button";

// Same reasoning as src/app/admin/layout.tsx: this area is entirely personalized,
// so there's no prerendering benefit — opt the whole segment out of Cache
// Components' static-shell validation instead of threading Suspense everywhere.
export const instant = false;

export default async function TeacherLayout({ children }: { children: ReactNode }) {
  try {
    await requireRole("teacher");
  } catch {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-6 py-3">
        <nav className="flex gap-4 text-sm font-medium text-neutral-700">
          <Link href="/teacher">My Projects</Link>
          <Link href="/teacher/new">New Project</Link>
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
