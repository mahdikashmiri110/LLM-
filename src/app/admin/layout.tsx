import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { requireRole } from "@/features/auth/guard";
import { AppShell } from "@/components/app-shell";
import type { NavItem } from "@/components/nav-links";

// This whole area is personalized/admin-only, so there's no prerendering benefit to
// chase — every page here depends on the session. Opts the segment out of Cache
// Components' static-shell validation instead of threading Suspense through pages
// that gain nothing from partial prerendering.
export const instant = false;

const NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/teachers", label: "Teachers" },
  { href: "/admin/students", label: "Students" },
  { href: "/admin/projects", label: "Projects" },
  { href: "/admin/submissions", label: "Submissions" },
  { href: "/admin/ai-settings", label: "AI settings" },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  try {
    await requireRole("admin");
  } catch {
    redirect("/login");
  }

  return (
    <AppShell role="Admin" home="/admin" items={NAV} wide>
      {children}
    </AppShell>
  );
}
