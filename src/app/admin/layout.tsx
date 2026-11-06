import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/features/auth/guard";
import { logoutAction } from "@/app/login/actions";
import { SubmitButton } from "@/components/submit-button";

// This whole area is personalized/admin-only, so there's no prerendering benefit to
// chase — every page here depends on the session. Opts the segment out of Cache
// Components' static-shell validation instead of threading Suspense through pages
// that gain nothing from partial prerendering.
export const instant = false;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  try {
    await requireRole("admin");
  } catch {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-6 py-3">
        <nav className="flex gap-4 text-sm font-medium text-neutral-700">
          <Link href="/admin">Dashboard</Link>
          <Link href="/admin/teachers">Teachers</Link>
          <Link href="/admin/students">Students</Link>
          <Link href="/admin/projects">All Projects</Link>
          <Link href="/admin/submissions">All Submissions</Link>
          <Link href="/admin/ai-settings">AI Settings</Link>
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
