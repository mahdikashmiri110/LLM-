import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { requireRole } from "@/features/auth/guard";
import { AppShell } from "@/components/app-shell";
import type { NavItem } from "@/components/nav-links";

// Same reasoning as src/app/admin/layout.tsx: this area is entirely personalized,
// so there's no prerendering benefit — opt the whole segment out of Cache
// Components' static-shell validation instead of threading Suspense everywhere.
export const instant = false;

const NAV: NavItem[] = [
  { href: "/teacher", label: "My projects", exact: true },
  { href: "/teacher/new", label: "New project" },
];

export default async function TeacherLayout({ children }: { children: ReactNode }) {
  try {
    await requireRole("teacher");
  } catch {
    redirect("/login");
  }

  return (
    <AppShell role="Teacher" home="/teacher" items={NAV}>
      {children}
    </AppShell>
  );
}
