import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { requireRole } from "@/features/auth/guard";
import { AppShell } from "@/components/app-shell";
import type { NavItem } from "@/components/nav-links";

// Same reasoning as the admin/teacher layouts: entirely personalized, auth-gated
// area with no prerendering benefit — opt out of Cache Components' static-shell
// validation instead of threading Suspense through every page.
export const instant = false;

const NAV: NavItem[] = [
  { href: "/student", label: "Projects", exact: true },
  { href: "/student/submissions", label: "My results" },
  { href: "/student/majors", label: "Find a major" },
];

export default async function StudentLayout({ children }: { children: ReactNode }) {
  try {
    await requireRole("student");
  } catch {
    redirect("/login");
  }

  return (
    <AppShell role="Student" home="/student" items={NAV} wide>
      {children}
    </AppShell>
  );
}
