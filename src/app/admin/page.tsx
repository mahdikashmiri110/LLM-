import Link from "next/link";
import { count } from "drizzle-orm";
import { db } from "@/db";
import { projects, submissions } from "@/db/schema";
import { listTeachers, listStudents } from "@/features/users";

// Personalized page: it reads the session and the database on every request, so it
// is allowed to block instead of being validated for instant navigation (see layout).
export const instant = false;

async function getDashboardCounts() {
  const [teachers, students, [projectRow], [submissionRow]] = await Promise.all([
    listTeachers(),
    listStudents(),
    db.select({ value: count() }).from(projects),
    db.select({ value: count() }).from(submissions),
  ]);

  return {
    teacherCount: teachers.length,
    studentCount: students.length,
    projectCount: projectRow.value,
    submissionCount: submissionRow.value,
  };
}

function StatCard({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link href={href} className="panel block transition-colors hover:border-lapis/50">
      <div className="font-display text-3xl font-semibold text-ink tabular-nums">{value}</div>
      <div className="mt-1 text-sm text-ink-soft">{label}</div>
    </Link>
  );
}

export default async function AdminDashboardPage() {
  const counts = await getDashboardCounts();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="h1">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Teachers" value={counts.teacherCount} href="/admin/teachers" />
        <StatCard label="Students" value={counts.studentCount} href="/admin/students" />
        <StatCard label="Projects" value={counts.projectCount} href="/admin/projects" />
        <StatCard label="Submissions" value={counts.submissionCount} href="/admin/submissions" />
      </div>
    </div>
  );
}
